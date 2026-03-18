import { spawn } from 'child_process';
import { createRequire } from 'module';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { SearchOptions, SearchResult, FileSearchOptions, SearchEngine, SearchInFilesOptions } from '@shared/types';
import { MAX_SEARCH_RESULTS, MAX_FILE_SIZE } from '@shared/constants';

const require = createRequire(import.meta.url);
const currentModuleDir = path.dirname(fileURLToPath(import.meta.url));
const ripgrepBinaryName = process.platform === 'win32' ? 'rg.exe' : 'rg';

function findPackageDirFromEntryPath(entryPath: string, packageName: string): string {
  let currentDir = path.dirname(entryPath);

  while (true) {
    const packageJsonPath = path.join(currentDir, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      try {
        const manifest = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { name?: string };
        if (manifest.name === packageName) {
          return currentDir;
        }
      } catch {
        // Ignore malformed manifest reads and continue walking up.
      }
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }

    currentDir = parentDir;
  }

  throw new Error(`Unable to locate package directory for "${packageName}" from "${entryPath}"`);
}

// Get ripgrep binary path from @vscode/ripgrep
function getRipgrepPath(): string {
  try {
    const localRipgrepPath = path.join(currentModuleDir, ripgrepBinaryName);
    try {
      fs.accessSync(localRipgrepPath);
      return localRipgrepPath;
    } catch {
      // Fall back to the package-installed ripgrep binary in development.
    }

    const ripgrepEntryPath = require.resolve('@vscode/ripgrep');
    const ripgrepPackageDir = findPackageDirFromEntryPath(ripgrepEntryPath, '@vscode/ripgrep');
    const installedRipgrepPath = path.join(ripgrepPackageDir, 'bin', ripgrepBinaryName);
    fs.accessSync(installedRipgrepPath);
    return installedRipgrepPath;
  } catch (error) {
    throw new Error('Failed to load ripgrep binary: ' + error);
  }
}

export class RipgrepSearchEngine implements SearchEngine {
  private rgPath: string;
  private fileTypes: { include: string[]; exclude: string[] };
  private ignoreDirs: string[];

  constructor(
    fileTypes: { include: string[]; exclude: string[] },
    ignoreDirs: string[]
  ) {
    this.rgPath = getRipgrepPath();
    this.fileTypes = fileTypes;
    this.ignoreDirs = ignoreDirs;
  }

  async searchContent(options: SearchOptions): Promise<SearchResult[]> {
    const args = this.buildContentSearchArgs(options, [options.path]);
    const output = await this.executeRipgrep(args);
    return this.parseContentResults(output, options.maxResults);
  }

  async searchContentInFiles(options: SearchInFilesOptions): Promise<SearchResult[]> {
    if (options.files.length === 0) {
      return [];
    }

    const args = this.buildContentSearchArgs(options, options.files);
    const output = await this.executeRipgrep(args);
    return this.parseContentResults(output, options.maxResults);
  }

  async searchFiles(options: FileSearchOptions): Promise<string[]> {
    const args = this.buildFileSearchArgs(options);
    const output = await this.executeRipgrep(args);
    return this.parseFileResults(output);
  }

  async findFilesContainingText(options: SearchOptions): Promise<string[]> {
    const args = this.buildFilesContainingTextArgs(options);
    const output = await this.executeRipgrep(args);
    return this.parseFileResults(output);
  }

  private buildContentSearchArgs(options: SearchOptions, targets: string[]): string[] {
    const args: string[] = [
      '--json',
      '--line-number',
      '--column',
      '--no-heading',
      '--with-filename',
      `--max-filesize=${MAX_FILE_SIZE}`,
    ];

    // Case sensitivity
    if (!options.caseSensitive) {
      args.push('--ignore-case');
    }

    // Regex mode
    if (!options.regex) {
      args.push('--fixed-strings');
    }

    // File type filters
    const fileTypes = options.fileTypes || this.fileTypes.include;
    fileTypes.forEach(type => {
      args.push('--glob', type);
    });

    // Exclude patterns
    this.fileTypes.exclude.forEach(type => {
      args.push('--glob', `!${type}`);
    });

    // Ignore directories
    this.ignoreDirs.forEach(dir => {
      this.getIgnoreGlobs(dir).forEach(glob => {
        args.push('--glob', glob);
      });
    });

    // Max results
    if (options.maxResults) {
      args.push('--max-count', options.maxResults.toString());
    }

    // Pattern and search targets
    args.push(options.pattern);
    args.push(...targets);

    return args;
  }

  private buildFileSearchArgs(options: FileSearchOptions): string[] {
    const args: string[] = [
      '--files',
      '--glob',
      options.regex ? options.pattern : `*${options.pattern}*`,
    ];

    // Ignore directories
    this.ignoreDirs.forEach(dir => {
      this.getIgnoreGlobs(dir).forEach(glob => {
        args.push('--glob', glob);
      });
    });

    args.push(options.path);

    return args;
  }

  private buildFilesContainingTextArgs(options: SearchOptions): string[] {
    const args: string[] = [
      '-l',
      '--no-heading',
      '--with-filename',
      `--max-filesize=${MAX_FILE_SIZE}`,
    ];

    if (!options.caseSensitive) {
      args.push('--ignore-case');
    }

    if (!options.regex) {
      args.push('--fixed-strings');
    }

    const fileTypes = options.fileTypes || this.fileTypes.include;
    fileTypes.forEach(type => {
      args.push('--glob', type);
    });

    this.fileTypes.exclude.forEach(type => {
      args.push('--glob', `!${type}`);
    });

    this.ignoreDirs.forEach(dir => {
      this.getIgnoreGlobs(dir).forEach(glob => {
        args.push('--glob', glob);
      });
    });

    args.push(options.pattern);
    args.push(options.path);

    return args;
  }

  private executeRipgrep(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const process = spawn(this.rgPath, args);
      let stdout = '';
      let stderr = '';

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        // ripgrep returns 0 for matches, 1 for no matches, 2+ for errors
        if (code === 0 || code === 1) {
          resolve(stdout);
        } else {
          reject(new Error(`ripgrep failed with code ${code}: ${stderr}`));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`Failed to spawn ripgrep: ${error.message}`));
      });
    });
  }

  private parseContentResults(output: string, maxResults?: number): SearchResult[] {
    const results: SearchResult[] = [];
    const lines = output.split('\n').filter(line => line.trim());

    for (const line of lines) {
      if (maxResults && results.length >= maxResults) {
        break;
      }

      try {
        const json = JSON.parse(line);
        if (json.type === 'match') {
          const data = json.data;
          results.push({
            file: data.path.text,
            line: data.line_number,
            column: data.submatches[0]?.start || 0,
            match: data.lines.text.trim(),
            context: data.lines.text,
          });
        }
      } catch (error) {
        // Skip invalid JSON lines
        continue;
      }
    }

    return results;
  }

  private parseFileResults(output: string): string[] {
    return output
      .split('\n')
      .filter(line => line.trim())
      .map(line => line.trim());
  }

  private getIgnoreGlobs(dir: string): string[] {
    const normalizedDir = dir
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '');

    if (!normalizedDir) {
      return [];
    }

    return [
      `!${normalizedDir}`,
      `!${normalizedDir}/**`,
      `!**/${normalizedDir}`,
      `!**/${normalizedDir}/**`,
    ];
  }

  updateConfig(
    fileTypes: { include: string[]; exclude: string[] },
    ignoreDirs: string[]
  ): void {
    this.fileTypes = fileTypes;
    this.ignoreDirs = ignoreDirs;
  }
}
