import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import pLimit from 'p-limit';
import { RipgrepSearchEngine } from './ripgrep-wrapper';
import {
  ReplaceOptions,
  ReplacementPreview,
  ReplacementResult,
  ReplacementFilePreview,
  ReplacementFileResult,
  ReplacementSample,
  SearchOptions,
} from '@shared/types';
import { MAX_FILE_SIZE } from '@shared/constants';

interface ReplaceServiceConfig {
  maxConcurrency: number;
}

export class TextReplaceService {
  private readonly searchEngine: RipgrepSearchEngine;
  private maxConcurrency: number;

  constructor(searchEngine: RipgrepSearchEngine, config: ReplaceServiceConfig) {
    this.searchEngine = searchEngine;
    this.maxConcurrency = Math.max(1, config.maxConcurrency);
  }

  async preview(options: ReplaceOptions, limits?: { maxFiles?: number; sampleMatchesPerFile?: number }): Promise<ReplacementPreview> {
    const targetFiles = await this.resolveTargetFiles(options);
    const maxFiles = Math.max(1, limits?.maxFiles ?? 20);
    const sampleMatchesPerFile = Math.max(1, limits?.sampleMatchesPerFile ?? 3);
    const limit = pLimit(this.maxConcurrency);

    const previews = await Promise.all(
      targetFiles.map(file =>
        limit(() => this.inspectFile(file, options, sampleMatchesPerFile))
      )
    );

    const matchedFiles = previews.filter((file): file is ReplacementFilePreview => file !== null);
    const totalMatches = matchedFiles.reduce((sum, file) => sum + file.matches, 0);

    return {
      fileCount: matchedFiles.length,
      totalMatches,
      files: matchedFiles.slice(0, maxFiles),
      truncated: matchedFiles.length > maxFiles,
    };
  }

  async apply(options: ReplaceOptions): Promise<ReplacementResult> {
    const applied = await this.applyWithUndo(options);
    return applied.result;
  }

  async applyWithUndo(options: ReplaceOptions): Promise<{ result: ReplacementResult; undoRecords: UndoRecord[]; snapshotDir: string }> {
    const targetFiles = await this.resolveTargetFiles(options);
    const limit = pLimit(this.maxConcurrency);
    const snapshotDir = await fs.mkdtemp(path.join(os.tmpdir(), 'faster-search-undo-'));

    const results = await Promise.all(
      targetFiles.map(file =>
        limit(() => this.replaceInFile(file, options, snapshotDir))
      )
    );

    const changedFiles = results.filter((file): file is ApplyFileResult => file !== null);

    return {
      result: {
        fileCount: changedFiles.length,
        totalReplacements: changedFiles.reduce((sum, file) => sum + file.replacements, 0),
        files: changedFiles.map(file => ({
          file: file.file,
          replacements: file.replacements,
        })),
      },
      undoRecords: changedFiles.map(file => ({
        file: file.file,
        snapshotPath: file.snapshotPath,
      })),
      snapshotDir,
    };
  }

  async undoFromSnapshotDir(snapshotDir: string, files: string[]): Promise<ReplacementResult> {
    const limit = pLimit(this.maxConcurrency);
    const restoredFiles = await Promise.all(
      files.map(file =>
        limit(async () => {
          const snapshotPath = path.join(snapshotDir, encodeSnapshotFileName(file));
          const originalContent = await fs.readFile(snapshotPath, 'utf8');
          await fs.writeFile(file, originalContent, 'utf8');
          return {
            file,
            replacements: 1,
          };
        })
      )
    );

    return {
      fileCount: restoredFiles.length,
      totalReplacements: restoredFiles.length,
      files: restoredFiles,
    };
  }

  updateConcurrency(maxConcurrency: number): void {
    this.maxConcurrency = Math.max(1, maxConcurrency);
  }

  private async resolveTargetFiles(options: ReplaceOptions): Promise<string[]> {
    if (options.files && options.files.length > 0) {
      return dedupePaths(
        options.files.map(file => resolveFileWithinBase(options.path, file))
      );
    }

    const searchOptions: SearchOptions = {
      pattern: options.search,
      path: options.path,
      regex: options.regex,
      caseSensitive: options.caseSensitive,
      fileTypes: options.fileTypes,
    };

    return dedupePaths(await this.searchEngine.findFilesContainingText(searchOptions));
  }

  private async inspectFile(filePath: string, options: ReplaceOptions, sampleMatchesPerFile: number): Promise<ReplacementFilePreview | null> {
    const content = await readTextFileSafely(filePath);
    const analysis = analyzeText(content, options, sampleMatchesPerFile);

    if (analysis.matches === 0) {
      return null;
    }

    return {
      file: filePath,
      matches: analysis.matches,
      samples: analysis.samples,
    };
  }

  private async replaceInFile(filePath: string, options: ReplaceOptions, snapshotDir: string): Promise<ApplyFileResult | null> {
    const content = await readTextFileSafely(filePath);
    const analysis = analyzeText(content, options, 0);

    if (analysis.matches === 0) {
      return null;
    }

    if (analysis.updatedContent === content) {
      return null;
    }

    if (options.createBackup) {
      await fs.writeFile(
        buildBackupPath(filePath, options.backupSuffix),
        content,
        'utf8'
      );
    }

    const snapshotPath = path.join(snapshotDir, encodeSnapshotFileName(filePath));
    await fs.writeFile(snapshotPath, content, 'utf8');
    await fs.writeFile(filePath, analysis.updatedContent, 'utf8');

    return {
      file: filePath,
      replacements: analysis.matches,
      snapshotPath,
    };
  }
}

interface UndoRecord {
  file: string;
  snapshotPath: string;
}

interface ApplyFileResult extends ReplacementFileResult {
  snapshotPath: string;
}

function analyzeText(content: string, options: ReplaceOptions, sampleLimit: number): { matches: number; samples: ReplacementSample[]; updatedContent: string } {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);
  const samples: ReplacementSample[] = [];
  const regex = createGlobalMatcher(options);
  let matches = 0;
  let updated = false;

  const startLine = Math.max(1, options.lineStart ?? 1);
  const endLine = Math.max(startLine, options.lineEnd ?? Number.MAX_SAFE_INTEGER);

  const updatedLines = lines.map((line, index) => {
    const lineNumber = index + 1;

    if (lineNumber < startLine || lineNumber > endLine) {
      return line;
    }

    const lineMatcher = cloneRegex(regex);
    let lineHasMatch = false;
    let match: RegExpExecArray | null;

    while ((match = lineMatcher.exec(line)) !== null) {
      lineHasMatch = true;
      matches += 1;

      if (sampleLimit > 0 && samples.length < sampleLimit) {
        samples.push({
          line: lineNumber,
          col: match.index + 1,
          text: compactText(line),
        });
      }

      if (match[0] === '') {
        lineMatcher.lastIndex += 1;
      }
    }

    if (!lineHasMatch) {
      return line;
    }

    updated = true;
    return line.replace(cloneRegex(regex), options.replacement);
  });

  return {
    matches,
    samples,
    updatedContent: updated ? updatedLines.join(eol) : content,
  };
}

function createGlobalMatcher(options: ReplaceOptions): RegExp {
  const source = options.regex ? options.search : escapeRegExp(options.search);
  const flags = options.caseSensitive ? 'g' : 'gi';
  return new RegExp(source, flags);
}

function cloneRegex(regex: RegExp): RegExp {
  return new RegExp(regex.source, regex.flags);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveFileWithinBase(basePath: string, filePath: string): string {
  if (path.isAbsolute(filePath)) {
    return path.resolve(filePath);
  }

  return path.resolve(basePath, filePath);
}

function dedupePaths(paths: string[]): string[] {
  return [...new Set(paths.map(item => path.resolve(item)))];
}

function compactText(text: string, maxLength: number = 160): string {
  const normalized = text.replace(/\s+/g, ' ').trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 3)}...`;
}

function buildBackupPath(filePath: string, backupSuffix?: string): string {
  const suffix = backupSuffix && backupSuffix.trim() ? backupSuffix.trim() : '.bak';
  return `${filePath}${suffix}`;
}

async function readTextFileSafely(filePath: string): Promise<string> {
  const stat = await fs.stat(filePath);
  if (stat.size > MAX_FILE_SIZE) {
    throw new Error(`File exceeds max supported size for replace operations: ${filePath}`);
  }

  const buffer = await fs.readFile(filePath);
  if (buffer.includes(0)) {
    throw new Error(`Binary or unsupported file detected during replace operation: ${filePath}`);
  }

  return buffer.toString('utf8');
}

function encodeSnapshotFileName(filePath: string): string {
  return Buffer.from(path.resolve(filePath), 'utf8').toString('hex');
}
