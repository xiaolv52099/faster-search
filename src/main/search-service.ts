import { RipgrepSearchEngine } from '@core/ripgrep-wrapper';
import { ConcurrentSearchManager } from '@core/concurrent-search';
import { FileSearchEngine } from '@core/file-search';
import { TextReplaceService } from '@core/text-replace';
import { SearchOptions, SearchResult, FileSearchOptions, ConcurrentSearchQuery, SearchInFilesOptions, ReplaceOptions, ReplacementPreview, ReplacementResult } from '@shared/types';
import { MCPConfig } from '@shared/config';
import { ConfigManager } from './config-manager';
import os from 'os';
import { randomUUID } from 'crypto';
import * as path from 'path';
import * as fs from 'fs/promises';

interface SearchSession {
  id: string;
  basePath: string;
  results: SearchResult[];
  createdAt: number;
}

interface ReplacePlan {
  id: string;
  options: ReplaceOptions;
  preview: ReplacementPreview;
  createdAt: number;
}

interface ReplaceUndoOperation {
  id: string;
  createdAt: number;
  snapshotDir: string;
  files: string[];
}

interface AccessRequest {
  id: string;
  path: string;
  createdAt: number;
}

type SearchServiceConfigManager = Pick<ConfigManager, 'getSearchConfig' | 'getMCPConfig' | 'setMCPConfig'>;

export class SearchService {
  private ripgrepEngine: RipgrepSearchEngine;
  private concurrentManager: ConcurrentSearchManager;
  private fileSearchEngine: FileSearchEngine;
  private textReplaceService: TextReplaceService;
  private configManager: SearchServiceConfigManager;
  private readonly searchSessions = new Map<string, SearchSession>();
  private readonly replacePlans = new Map<string, ReplacePlan>();
  private lastUndoOperation: ReplaceUndoOperation | null = null;
  private readonly accessRequests = new Map<string, AccessRequest>();

  constructor(configManager: SearchServiceConfigManager) {
    this.configManager = configManager;
    const searchConfig = configManager.getSearchConfig();
    const resolvedConcurrency = resolveSearchConcurrency(searchConfig.maxConcurrency);

    this.ripgrepEngine = new RipgrepSearchEngine(
      searchConfig.fileTypes,
      searchConfig.ignoreDirs
    );

    this.concurrentManager = new ConcurrentSearchManager(
      this.ripgrepEngine,
      resolvedConcurrency
    );

    this.fileSearchEngine = new FileSearchEngine(this.ripgrepEngine);
    this.textReplaceService = new TextReplaceService(this.ripgrepEngine, {
      maxConcurrency: resolvedConcurrency,
    });
  }

  async searchContent(options: SearchOptions): Promise<SearchResult[]> {
    return this.ripgrepEngine.searchContent(options);
  }

  async createSearchSession(options: SearchOptions | SearchInFilesOptions): Promise<SearchSession> {
    this.pruneCaches();
    const results = 'files' in options
      ? await this.searchContentInFiles(options)
      : await this.searchContent(options);
    const session: SearchSession = {
      id: randomUUID(),
      basePath: options.path,
      results,
      createdAt: Date.now(),
    };
    this.searchSessions.set(session.id, session);
    this.enforceSearchSessionLimit();
    return session;
  }

  async searchFiles(options: FileSearchOptions): Promise<string[]> {
    return this.fileSearchEngine.searchFiles(options);
  }

  async searchContentInFiles(options: SearchInFilesOptions): Promise<SearchResult[]> {
    return this.ripgrepEngine.searchContentInFiles(options);
  }

  async previewReplaceContent(options: ReplaceOptions, limits?: { maxFiles?: number; sampleMatchesPerFile?: number }): Promise<ReplacementPreview> {
    return this.textReplaceService.preview(options, limits);
  }

  async createReplacePlan(options: ReplaceOptions, limits?: { maxFiles?: number; sampleMatchesPerFile?: number }): Promise<ReplacePlan> {
    this.pruneCaches();
    const preview = await this.previewReplaceContent(options, limits);
    const plan: ReplacePlan = {
      id: randomUUID(),
      options,
      preview,
      createdAt: Date.now(),
    };
    this.replacePlans.set(plan.id, plan);
    return plan;
  }

  async replaceContent(options: ReplaceOptions): Promise<ReplacementResult> {
    return this.textReplaceService.apply(options);
  }

  async applyReplacePlan(planId: string): Promise<ReplacementResult> {
    const plan = this.getReplacePlan(planId);
    return this.applyAndTrackUndo(plan.options);
  }

  async applyAndTrackUndo(options: ReplaceOptions): Promise<ReplacementResult> {
    const applied = await this.textReplaceService.applyWithUndo(options);
    await this.clearUndoSnapshots();
    this.lastUndoOperation = {
      id: randomUUID(),
      createdAt: Date.now(),
      snapshotDir: applied.snapshotDir,
      files: applied.undoRecords.map(record => record.file),
    };
    return applied.result;
  }

  async undoLastReplace(): Promise<ReplacementResult> {
    if (!this.lastUndoOperation || this.lastUndoOperation.files.length === 0) {
      return {
        fileCount: 0,
        totalReplacements: 0,
        files: [],
      };
    }

    const result = await this.textReplaceService.undoFromSnapshotDir(
      this.lastUndoOperation.snapshotDir,
      this.lastUndoOperation.files
    );
    await this.clearUndoSnapshots();
    this.lastUndoOperation = null;
    return result;
  }

  async concurrentSearch(queries: ConcurrentSearchQuery[]): Promise<SearchResult[]> {
    return this.concurrentManager.concurrentSearch(queries);
  }

  getMcpConfig(): MCPConfig {
    return this.configManager.getMCPConfig();
  }

  updateMcpConfig(config: Partial<MCPConfig>): MCPConfig {
    this.configManager.setMCPConfig(config);
    return this.getMcpConfig();
  }

  createAccessRequest(targetPath: string): AccessRequest {
    this.pruneCaches();
    const request: AccessRequest = {
      id: randomUUID(),
      path: path.resolve(targetPath),
      createdAt: Date.now(),
    };
    this.accessRequests.set(request.id, request);
    return request;
  }

  getAccessRequest(accessRequestId: string): AccessRequest {
    this.pruneCaches();
    const request = this.accessRequests.get(accessRequestId);
    if (!request) {
      throw new Error(`access_request_id not found or expired: ${accessRequestId}`);
    }
    return request;
  }

  getSearchSession(sessionId: string): SearchSession {
    this.pruneCaches();
    const session = this.searchSessions.get(sessionId);
    if (!session) {
      throw new Error(`search_id not found or expired: ${sessionId}`);
    }
    return session;
  }

  getReplacePlan(planId: string): ReplacePlan {
    this.pruneCaches();
    const plan = this.replacePlans.get(planId);
    if (!plan) {
      throw new Error(`replace_plan_id not found or expired: ${planId}`);
    }
    return plan;
  }

  updateConfig(): void {
    const searchConfig = this.configManager.getSearchConfig();
    this.ripgrepEngine.updateConfig(
      searchConfig.fileTypes,
      searchConfig.ignoreDirs
    );
    const resolvedConcurrency = resolveSearchConcurrency(searchConfig.maxConcurrency);
    this.concurrentManager.updateConcurrency(resolvedConcurrency);
    this.textReplaceService.updateConcurrency(resolvedConcurrency);
  }

  private pruneCaches(): void {
    const now = Date.now();
    const ttlMs = 15 * 60 * 1000;

    for (const [id, session] of this.searchSessions.entries()) {
      if (now - session.createdAt > ttlMs) {
        this.searchSessions.delete(id);
      }
    }

    for (const [id, plan] of this.replacePlans.entries()) {
      if (now - plan.createdAt > ttlMs) {
        this.replacePlans.delete(id);
      }
    }

    if (this.lastUndoOperation && now - this.lastUndoOperation.createdAt > ttlMs) {
      void this.clearUndoSnapshots();
      this.lastUndoOperation = null;
    }

    for (const [id, request] of this.accessRequests.entries()) {
      if (now - request.createdAt > ttlMs) {
        this.accessRequests.delete(id);
      }
    }
  }

  private enforceSearchSessionLimit(): void {
    const maxSessions = 10;
    if (this.searchSessions.size <= maxSessions) {
      return;
    }

    const sortedSessions = [...this.searchSessions.values()]
      .sort((left, right) => left.createdAt - right.createdAt);

    while (sortedSessions.length > maxSessions) {
      const session = sortedSessions.shift();
      if (session) {
        this.searchSessions.delete(session.id);
      }
    }
  }

  private async clearUndoSnapshots(): Promise<void> {
    if (!this.lastUndoOperation) {
      return;
    }

    await fs.rm(this.lastUndoOperation.snapshotDir, { recursive: true, force: true });
  }
}

function resolveSearchConcurrency(configuredConcurrency?: number): number {
  if (configuredConcurrency && configuredConcurrency > 0) {
    return configuredConcurrency;
  }

  const cpuCount = Math.max(1, os.cpus().length || 1);
  return Math.max(2, Math.min(16, cpuCount - 1 || 1));
}
