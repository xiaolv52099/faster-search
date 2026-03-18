import { CallToolRequest, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { SearchService } from '@main/search-service';
import {
  SearchOptions,
  FileSearchOptions,
  ConcurrentSearchQuery,
  SearchInFilesOptions,
  SearchResult,
  ReplaceOptions,
  ReplacementResult,
} from '@shared/types';
import { PathValidator, PathAccessCheckResult } from '@shared/path-validator';
import * as path from 'path';

export async function handleToolCall(
  request: CallToolRequest,
  searchService: SearchService,
  allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'search_content':
        return await handleSearchContent(args, searchService, allowedWorkspaces);
      case 'check_path_access':
        return await handleCheckPathAccess(args, searchService);
      case 'search_files':
        return await handleSearchFiles(args, searchService, allowedWorkspaces);
      case 'search_content_in_files':
        return await handleSearchContentInFiles(args, searchService, allowedWorkspaces);
      case 'concurrent_search':
        return await handleConcurrentSearch(args, searchService, allowedWorkspaces);
      case 'preview_replace_content':
        return await handlePreviewReplaceContent(args, searchService, allowedWorkspaces);
      case 'replace_content':
        return await handleReplaceContent(args, searchService, allowedWorkspaces);
      case 'replace_content_in_files':
        return await handleReplaceContent(args, searchService, allowedWorkspaces);
      case 'undo_last_replace':
        return await handleUndoLastReplace(searchService);
      case 'update_path_access_policy':
        return await handleUpdatePathAccessPolicy(args, searchService);
      default:
        return errorResult(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : String(error));
  }
}

async function handleSearchContent(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const paging = getPagingOptions(args);
  let searchId = asOptionalString(args.search_id);
  let basePath: string;
  let results: SearchResult[];

  if (searchId) {
    const session = searchService.getSearchSession(searchId);
    basePath = session.basePath;
    results = session.results;
  } else {
    ensureAllowedPath(searchService, args.path);

    const options: SearchOptions = {
      pattern: requireString(args.pattern, 'pattern'),
      path: args.path,
      regex: args.regex ?? false,
      caseSensitive: args.case_sensitive ?? false,
      fileTypes: args.file_types,
      maxResults: paging.fetchLimit,
    };

    const session = await searchService.createSearchSession(options);
    searchId = session.id;
    basePath = session.basePath;
    results = session.results;
  }

  const page = buildPage(results, paging.offset, paging.limit);
  return jsonResult({
    search_id: searchId,
    base: normalizeBasePath(basePath),
    offset: paging.offset,
    limit: paging.limit,
    returned: page.hits.length,
    has_more: page.hasMore,
    next_offset: page.nextOffset,
    hits: page.hits.map(hit => formatHit(basePath, hit)),
  });
}

async function handleSearchContentInFiles(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const paging = getPagingOptions(args);
  let searchId = asOptionalString(args.search_id);
  let basePath: string;
  let results: SearchResult[];
  let files: string[] | undefined;

  if (searchId) {
    const session = searchService.getSearchSession(searchId);
    basePath = session.basePath;
    results = session.results;
  } else {
    ensureAllowedPath(searchService, args.path);
    const rawFiles = requireStringArray(args.files, 'files');
    const resolvedFiles = resolveFilesWithinBase(args.path, rawFiles);
    resolvedFiles.forEach(filePath => ensureAllowedPath(searchService, filePath));

    const options: SearchInFilesOptions = {
      pattern: requireString(args.pattern, 'pattern'),
      path: args.path,
      files: resolvedFiles,
      regex: args.regex ?? false,
      caseSensitive: args.case_sensitive ?? false,
      maxResults: paging.fetchLimit,
    };

    const session = await searchService.createSearchSession(options);
    searchId = session.id;
    basePath = session.basePath;
    results = session.results;
    files = rawFiles;
  }

  const page = buildPage(results, paging.offset, paging.limit);
  return jsonResult({
    search_id: searchId,
    base: normalizeBasePath(basePath),
    files,
    offset: paging.offset,
    limit: paging.limit,
    returned: page.hits.length,
    has_more: page.hasMore,
    next_offset: page.nextOffset,
    hits: page.hits.map(hit => formatHit(basePath, hit)),
  });
}

async function handleSearchFiles(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  ensureAllowedPath(searchService, args.path);

  const options: FileSearchOptions = {
    pattern: requireString(args.pattern, 'pattern'),
    path: args.path,
    regex: args.regex ?? false,
  };

  const results = await searchService.searchFiles(options);
  return jsonResult({
    base: normalizeBasePath(options.path),
    count: results.length,
    files: results.map(file => toRelativePath(options.path, file)),
  });
}

async function handleConcurrentSearch(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const queries: ConcurrentSearchQuery[] = args.queries;
  if (!Array.isArray(queries) || queries.length === 0) {
    throw new Error('queries must be a non-empty array');
  }

  for (const query of queries) {
    ensureAllowedPath(searchService, query.path);
  }

  const results = await searchService.concurrentSearch(queries);
  const basePaths = queries.map(query => query.path);

  return jsonResult({
    bases: basePaths.map(normalizeBasePath),
    count: results.length,
    hits: results.map(hit => ({
      path: toRelativeFromAnyBase(basePaths, hit.file),
      line: hit.line,
      col: hit.column,
      text: compactText(hit.match),
    })),
  });
}

async function handlePreviewReplaceContent(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const options = validateAndBuildReplaceOptions(args, searchService);
  const limits = {
    maxFiles: Math.max(1, toInteger(args.max_files, 20)),
    sampleMatchesPerFile: Math.max(1, toInteger(args.sample_matches_per_file, 3)),
  };
  const plan = await searchService.createReplacePlan(options, limits);

  return jsonResult({
    replace_plan_id: plan.id,
    base: normalizeBasePath(options.path),
    file_count: plan.preview.fileCount,
    total_matches: plan.preview.totalMatches,
    truncated: plan.preview.truncated,
    files: plan.preview.files.map(file => ({
      path: toRelativePath(options.path, file.file),
      matches: file.matches,
      samples: file.samples.map(sample => ({
        line: sample.line,
        col: sample.col,
        text: sample.text,
      })),
    })),
  });
}

async function handleReplaceContent(
  args: any,
  searchService: SearchService,
  _allowedWorkspaces: string[]
): Promise<CallToolResult> {
  const replacePlanId = asOptionalString(args.replace_plan_id);
  let basePath: string;
  let result: ReplacementResult;

  if (replacePlanId) {
    const plan = searchService.getReplacePlan(replacePlanId);
    basePath = plan.options.path;
    result = await searchService.applyReplacePlan(replacePlanId);
  } else {
    const options = validateAndBuildReplaceOptions(args, searchService);
    basePath = options.path;
    result = await searchService.applyAndTrackUndo(options);
  }

  return jsonResult({
    base: normalizeBasePath(basePath),
    file_count: result.fileCount,
    total_replacements: result.totalReplacements,
    files: result.files.map(file => ({
      path: toRelativePath(basePath, file.file),
      replacements: file.replacements,
    })),
  });
}

async function handleUndoLastReplace(searchService: SearchService): Promise<CallToolResult> {
  const result = await searchService.undoLastReplace();
  return jsonResult({
    file_count: result.fileCount,
    restored_files: result.files.map(file => file.file.replace(/\\/g, '/')),
  });
}

async function handleCheckPathAccess(args: any, searchService: SearchService): Promise<CallToolResult> {
  const targetPath = requireString(args.path, 'path');
  const analysis = analyzePathAccess(searchService, targetPath);
  const accessRequest = analysis.allowed ? null : searchService.createAccessRequest(targetPath);

  return jsonResult({
    access_request_id: accessRequest?.id ?? null,
    ...formatAccessAnalysis(analysis),
  });
}

async function handleUpdatePathAccessPolicy(args: any, searchService: SearchService): Promise<CallToolResult> {
  const targetPath = normalizeBasePath(requireString(args.path, 'path'));
  const action = requireString(args.action, 'action');
  const accessRequestId = requireString(args.access_request_id, 'access_request_id');
  const accessRequest = searchService.getAccessRequest(accessRequestId);
  const currentConfig = searchService.getMcpConfig();

  if (normalizeBasePath(accessRequest.path) !== targetPath) {
    throw new Error('access_request_id does not match the requested path');
  }

  if (action === 'add_to_whitelist') {
    const allowedWorkspaces = dedupePaths([...currentConfig.allowedWorkspaces, targetPath]);
    const updated = searchService.updateMcpConfig({ allowedWorkspaces });
    return jsonResult({
      action,
      path: targetPath,
      allowed_workspaces: updated.allowedWorkspaces,
      blocked_paths: updated.blockedPaths,
    });
  }

  if (action === 'remove_from_blacklist') {
    const blockedPaths = currentConfig.blockedPaths.filter(item => normalizeBasePath(item) !== targetPath);
    const updated = searchService.updateMcpConfig({ blockedPaths });
    return jsonResult({
      action,
      path: targetPath,
      allowed_workspaces: updated.allowedWorkspaces,
      blocked_paths: updated.blockedPaths,
    });
  }

  if (action === 'add_to_blacklist') {
    const blockedPaths = dedupePaths([...currentConfig.blockedPaths, targetPath]);
    const updated = searchService.updateMcpConfig({ blockedPaths });
    return jsonResult({
      action,
      path: targetPath,
      allowed_workspaces: updated.allowedWorkspaces,
      blocked_paths: updated.blockedPaths,
    });
  }

  throw new Error(`unsupported action: ${action}`);
}

function validateAndBuildReplaceOptions(args: any, searchService: SearchService): ReplaceOptions {
  ensureAllowedPath(searchService, args.path);

  const options: ReplaceOptions = {
    search: requireString(args.search, 'search'),
    replacement: typeof args.replacement === 'string' ? args.replacement : '',
    path: args.path,
    files: Array.isArray(args.files) ? resolveFilesWithinBase(args.path, args.files) : undefined,
    regex: args.regex ?? false,
    caseSensitive: args.case_sensitive ?? false,
    fileTypes: args.file_types,
    lineStart: typeof args.line_start === 'number' ? Math.max(1, Math.trunc(args.line_start)) : undefined,
    lineEnd: typeof args.line_end === 'number' ? Math.max(1, Math.trunc(args.line_end)) : undefined,
    createBackup: args.create_backup ?? false,
    backupSuffix: typeof args.backup_suffix === 'string' ? args.backup_suffix : undefined,
  };

  if (typeof args.replacement !== 'string') {
    throw new Error('replacement must be a string');
  }

  if (options.files) {
    if (options.files.length === 0) {
      throw new Error('files must be a non-empty array when provided');
    }
    options.files.forEach(filePath => ensureAllowedPath(searchService, filePath));
  }

  if (options.lineStart && options.lineEnd && options.lineEnd < options.lineStart) {
    throw new Error('line_end must be greater than or equal to line_start');
  }

  return options;
}

function ensureAllowedPath(searchService: SearchService, searchPath: string): void {
  const analysis = analyzePathAccess(searchService, searchPath);
  if (!analysis.allowed) {
    throw new Error(JSON.stringify(formatAccessDeniedError(analysis)));
  }
}

function jsonResult(payload: unknown): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function errorResult(message: string): CallToolResult {
  const parsed = tryParseJson(message);
  return {
    content: [
      {
        type: 'text',
        text: parsed ? JSON.stringify(parsed, null, 2) : `Error: ${message}`,
      },
    ],
    isError: true,
  };
}

function normalizeBasePath(searchPath: string): string {
  return path.resolve(searchPath);
}

function getPagingOptions(args: any): { offset: number; limit: number; fetchLimit: number } {
  const offset = Math.max(0, toInteger(args.offset, 0));
  const limit = Math.max(1, toInteger(args.limit, args.max_results ?? 20));
  return {
    offset,
    limit,
    fetchLimit: offset + limit + 1,
  };
}

function toInteger(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  return fallback;
}

function buildPage(results: SearchResult[], offset: number, limit: number) {
  const pagedResults = results.slice(offset, offset + limit);
  const hasMore = results.length > offset + limit;
  return {
    hits: pagedResults,
    hasMore,
    nextOffset: hasMore ? offset + limit : null,
  };
}

function formatHit(basePath: string, result: SearchResult) {
  return {
    path: toRelativePath(basePath, result.file),
    line: result.line,
    col: result.column,
    text: compactText(result.match),
  };
}

function toRelativePath(basePath: string, targetPath: string): string {
  const normalizedBase = path.resolve(basePath);
  const normalizedTarget = path.resolve(targetPath);
  const relativePath = path.relative(normalizedBase, normalizedTarget);
  if (!relativePath || relativePath.startsWith('..')) {
    return normalizedTarget;
  }
  return relativePath.replace(/\\/g, '/');
}

function toRelativeFromAnyBase(basePaths: string[], targetPath: string): string {
  const normalizedTarget = path.resolve(targetPath);
  const relativeCandidates = basePaths
    .map(basePath => toRelativePath(basePath, normalizedTarget))
    .filter(candidate => candidate !== normalizedTarget);

  if (relativeCandidates.length === 0) {
    return normalizedTarget;
  }

  return relativeCandidates.sort((left, right) => left.length - right.length)[0];
}

function resolveFilesWithinBase(basePath: string, files: string[]): string[] {
  const normalizedBase = path.resolve(basePath);
  return files.map(filePath => (
    path.isAbsolute(filePath)
      ? path.resolve(filePath)
      : path.resolve(normalizedBase, filePath)
  ));
}

function compactText(text: string, maxLength: number = 160): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 3)}...`;
}

function requireString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${fieldName} must be a non-empty string`);
  }
  return value;
}

function requireStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value) || value.length === 0 || value.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new Error(`${fieldName} must be a non-empty string array`);
  }
  return value;
}

function asOptionalString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function analyzePathAccess(searchService: SearchService, targetPath: string): PathAccessCheckResult {
  const mcpConfig = searchService.getMcpConfig();
  return PathValidator.analyzePathAccess(
    targetPath,
    mcpConfig.allowedWorkspaces,
    mcpConfig.blockedPaths
  );
}

function formatAccessAnalysis(analysis: PathAccessCheckResult) {
  return {
    allowed: analysis.allowed,
    path: analysis.normalizedPath.replace(/\\/g, '/'),
    reason: analysis.reason,
    matched_allowed_workspace: analysis.matchedAllowedWorkspace?.replace(/\\/g, '/'),
    matched_blocked_path: analysis.matchedBlockedPath?.replace(/\\/g, '/'),
    suggested_action: analysis.suggestedAction ?? null,
    suggested_user_question: analysis.suggestedUserQuestion ?? null,
  };
}

function formatAccessDeniedError(analysis: PathAccessCheckResult) {
  return {
    error: 'path_access_denied',
    ...formatAccessAnalysis(analysis),
  };
}

function tryParseJson(message: string): unknown | null {
  try {
    return JSON.parse(message);
  } catch {
    return null;
  }
}

function dedupePaths(paths: string[]): string[] {
  return [...new Set(paths.map(item => normalizeBasePath(item)))];
}
