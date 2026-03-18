import * as path from 'path';

export type PathAccessReason =
  | 'allowed'
  | 'no_whitelist'
  | 'outside_whitelist'
  | 'blocked_by_blacklist';

export interface PathAccessCheckResult {
  allowed: boolean;
  normalizedPath: string;
  reason: PathAccessReason;
  matchedAllowedWorkspace?: string;
  matchedBlockedPath?: string;
  suggestedAction?: 'add_to_whitelist' | 'remove_from_blacklist';
  suggestedUserQuestion?: string;
}

export class PathValidator {
  static isPathAllowed(searchPath: string, allowedWorkspaces: string[], blockedPaths: string[] = []): boolean {
    return this.analyzePathAccess(searchPath, allowedWorkspaces, blockedPaths).allowed;
  }

  static analyzePathAccess(searchPath: string, allowedWorkspaces: string[], blockedPaths: string[] = []): PathAccessCheckResult {
    const normalizedPath = path.resolve(searchPath);

    const matchedBlockedPath = blockedPaths
      .map(blockedPath => path.resolve(blockedPath))
      .find(blockedPath => this.isSameOrDescendant(normalizedPath, blockedPath));

    if (matchedBlockedPath) {
      return {
        allowed: false,
        normalizedPath,
        reason: 'blocked_by_blacklist',
        matchedBlockedPath,
        suggestedAction: 'remove_from_blacklist',
        suggestedUserQuestion: `Path "${normalizedPath}" is blocked by blacklist entry "${matchedBlockedPath}". Ask the user whether this blacklist entry should be removed.`,
      };
    }

    if (allowedWorkspaces.length === 0) {
      return {
        allowed: false,
        normalizedPath,
        reason: 'no_whitelist',
        suggestedAction: 'add_to_whitelist',
        suggestedUserQuestion: `No allowed workspaces are configured. Ask the user whether "${normalizedPath}" should be added to the whitelist.`,
      };
    }

    const matchedAllowedWorkspace = allowedWorkspaces
      .map(workspace => path.resolve(workspace))
      .find(workspace => this.isSameOrDescendant(normalizedPath, workspace));

    if (!matchedAllowedWorkspace) {
      return {
        allowed: false,
        normalizedPath,
        reason: 'outside_whitelist',
        suggestedAction: 'add_to_whitelist',
        suggestedUserQuestion: `Path "${normalizedPath}" is not inside the current whitelist. Ask the user whether it should be added to allowed workspaces.`,
      };
    }

    return {
      allowed: true,
      normalizedPath,
      reason: 'allowed',
      matchedAllowedWorkspace,
    };
  }

  static getValidationError(searchPath: string, allowedWorkspaces: string[], blockedPaths: string[] = []): string {
    const analysis = this.analyzePathAccess(searchPath, allowedWorkspaces, blockedPaths);

    if (analysis.reason === 'blocked_by_blacklist') {
      return `Path "${analysis.normalizedPath}" is blocked by blacklist entry "${analysis.matchedBlockedPath}".`;
    }

    if (analysis.reason === 'no_whitelist') {
      return 'No allowed workspaces are configured. Add a workspace to the whitelist before using MCP search or replace.';
    }

    if (analysis.reason === 'outside_whitelist') {
      return `Path "${analysis.normalizedPath}" is not inside the allowed workspace whitelist.\nAllowed workspaces:\n${allowedWorkspaces.map(workspace => `  - ${path.resolve(workspace)}`).join('\n')}`;
    }

    return `Path "${analysis.normalizedPath}" is allowed.`;
  }

  static isValidWorkspacePath(workspacePath: string): boolean {
    try {
      const fs = require('fs');
      const normalizedPath = path.resolve(workspacePath);
      return fs.existsSync(normalizedPath) && fs.statSync(normalizedPath).isDirectory();
    } catch {
      return false;
    }
  }

  static normalizePath(inputPath: string): string {
    return path.resolve(inputPath);
  }

  private static isSameOrDescendant(targetPath: string, basePath: string): boolean {
    const normalizedTarget = path.resolve(targetPath);
    const normalizedBase = path.resolve(basePath);
    const relativePath = path.relative(normalizedBase, normalizedTarget);

    return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
  }
}
