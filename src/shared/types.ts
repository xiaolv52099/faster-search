// Search related types
export interface SearchOptions {
  pattern: string;
  path: string;
  regex?: boolean;
  caseSensitive?: boolean;
  fileTypes?: string[];
  maxResults?: number;
}

export interface SearchInFilesOptions extends SearchOptions {
  files: string[];
}

export interface ReplaceOptions {
  search: string;
  replacement: string;
  path: string;
  files?: string[];
  regex?: boolean;
  caseSensitive?: boolean;
  fileTypes?: string[];
  lineStart?: number;
  lineEnd?: number;
  createBackup?: boolean;
  backupSuffix?: string;
}

export interface ReplacementSample {
  line: number;
  col: number;
  text: string;
}

export interface ReplacementFilePreview {
  file: string;
  matches: number;
  samples: ReplacementSample[];
}

export interface ReplacementPreview {
  fileCount: number;
  totalMatches: number;
  files: ReplacementFilePreview[];
  truncated: boolean;
}

export interface ReplacementFileResult {
  file: string;
  replacements: number;
}

export interface ReplacementResult {
  fileCount: number;
  totalReplacements: number;
  files: ReplacementFileResult[];
}

export interface SearchResult {
  file: string;
  line: number;
  column: number;
  match: string;
  context?: string;
}

export interface FileSearchOptions {
  pattern: string;
  path: string;
  regex?: boolean;
}

export interface ConcurrentSearchQuery {
  pattern: string;
  path: string;
  regex?: boolean;
}

// Search engine interface
export interface SearchEngine {
  searchContent(options: SearchOptions): Promise<SearchResult[]>;
  searchContentInFiles(options: SearchInFilesOptions): Promise<SearchResult[]>;
  searchFiles(options: FileSearchOptions): Promise<string[]>;
}
