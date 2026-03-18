export const TOOLS = [
  {
    name: 'check_path_access',
    description: 'Check whether a path is currently allowed by MCP whitelist and blacklist rules, and return a suggestion the AI can ask the user about if access is denied.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'The file or directory path to check.',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'search_content',
    description: 'Search for content within files using ripgrep. Supports regex patterns, file type filtering, and paged results so the client can fetch matches incrementally.',
    inputSchema: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'The search pattern to look for',
        },
        path: {
          type: 'string',
          description: 'The absolute directory path to search in. Must be within allowed workspaces. Example: "D:\\projects\\myapp" or "/home/user/projects/myapp"',
        },
        search_id: {
          type: 'string',
          description: 'Optional cached search session id returned by a previous search_content call. When provided, the tool reuses cached results for pagination.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether to use regex pattern matching (default: false)',
          default: false,
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether the search should be case sensitive (default: false)',
          default: false,
        },
        file_types: {
          type: 'array',
          items: { type: 'string' },
          description: 'File type patterns to include (e.g., ["*.ts", "*.js"])',
        },
        max_results: {
          type: 'number',
          description: 'Legacy alias for limit. Maximum number of results to return for this page.',
          default: 20,
        },
        offset: {
          type: 'number',
          description: 'Zero-based starting offset for paged results (default: 0)',
          default: 0,
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results to return for this page (default: 20)',
          default: 20,
        },
      },
      required: [],
    },
  },
  {
    name: 'search_content_in_files',
    description: 'Search file contents only within a provided file list. Ideal for a two-step flow: search_files first, then search_content_in_files for paged detailed matches.',
    inputSchema: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'The search pattern to look for',
        },
        path: {
          type: 'string',
          description: 'Base workspace path used to resolve relative file paths. Must be within allowed workspaces.',
        },
        search_id: {
          type: 'string',
          description: 'Optional cached search session id returned by a previous search_content_in_files call. When provided, the tool reuses cached results for pagination.',
        },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of files to search. Supports relative paths from path or absolute paths within the allowed workspace.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether to use regex pattern matching (default: false)',
          default: false,
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether the search should be case sensitive (default: false)',
          default: false,
        },
        offset: {
          type: 'number',
          description: 'Zero-based starting offset for paged results (default: 0)',
          default: 0,
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results to return for this page (default: 20)',
          default: 20,
        },
      },
      required: [],
    },
  },
  {
    name: 'search_files',
    description: 'Search for files by name pattern. IMPORTANT: The path parameter must be within the configured allowed workspaces.',
    inputSchema: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'The file name pattern to search for',
        },
        path: {
          type: 'string',
          description: 'The absolute directory path to search in. Must be within allowed workspaces.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether to use regex pattern matching (default: false)',
          default: false,
        },
      },
      required: ['pattern', 'path'],
    },
  },
  {
    name: 'concurrent_search',
    description: 'Execute multiple search queries concurrently for better performance. IMPORTANT: All path parameters must be within the configured allowed workspaces.',
    inputSchema: {
      type: 'object',
      properties: {
        queries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pattern: { type: 'string' },
              path: { type: 'string' },
              regex: { type: 'boolean', default: false },
            },
            required: ['pattern', 'path'],
          },
          description: 'Array of search queries to execute concurrently',
        },
      },
      required: ['queries'],
    },
  },
  {
    name: 'preview_replace_content',
    description: 'Preview text replacements before writing files. Supports whole-folder replacement, specific files, optional file type filters, and optional line ranges.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'The text or regex pattern to replace',
        },
        replacement: {
          type: 'string',
          description: 'The replacement text',
        },
        path: {
          type: 'string',
          description: 'Base workspace path used to search and resolve relative file paths. Must be within allowed workspaces.',
        },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of files to replace in. Supports relative paths from path or absolute paths within the allowed workspace.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether search should be treated as a regex pattern',
          default: false,
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether matching should be case sensitive',
          default: false,
        },
        file_types: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional file type patterns to include when files is omitted',
        },
        line_start: {
          type: 'number',
          description: 'Optional inclusive starting line number',
        },
        line_end: {
          type: 'number',
          description: 'Optional inclusive ending line number',
        },
        max_files: {
          type: 'number',
          description: 'Maximum number of files to include in preview output',
          default: 20,
        },
        sample_matches_per_file: {
          type: 'number',
          description: 'Maximum preview samples to include per file',
          default: 3,
        },
      },
      required: [],
    },
  },
  {
    name: 'replace_content',
    description: 'Apply text replacements to files. Supports whole-folder replacement, specific files, optional file type filters, and optional line ranges.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'The text or regex pattern to replace',
        },
        replacement: {
          type: 'string',
          description: 'The replacement text',
        },
        path: {
          type: 'string',
          description: 'Base workspace path used to search and resolve relative file paths. Must be within allowed workspaces.',
        },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of files to replace in. Supports relative paths from path or absolute paths within the allowed workspace.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether search should be treated as a regex pattern',
          default: false,
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether matching should be case sensitive',
          default: false,
        },
        file_types: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional file type patterns to include when files is omitted',
        },
        line_start: {
          type: 'number',
          description: 'Optional inclusive starting line number',
        },
        line_end: {
          type: 'number',
          description: 'Optional inclusive ending line number',
        },
        create_backup: {
          type: 'boolean',
          description: 'Whether to create a backup copy before writing each changed file',
          default: false,
        },
        backup_suffix: {
          type: 'string',
          description: 'Optional suffix for backup files, default is .bak',
        },
      },
      required: ['search', 'replacement', 'path'],
    },
  },
  {
    name: 'replace_content_in_files',
    description: 'Apply text replacements only inside a provided file list. Best paired with search_files or search_content_in_files for low-context workflows.',
    inputSchema: {
      type: 'object',
      properties: {
        search: {
          type: 'string',
          description: 'The text or regex pattern to replace',
        },
        replacement: {
          type: 'string',
          description: 'The replacement text',
        },
        path: {
          type: 'string',
          description: 'Base workspace path used to resolve relative file paths. Must be within allowed workspaces.',
        },
        replace_plan_id: {
          type: 'string',
          description: 'Optional plan id returned by preview_replace_content. When provided, the server uses the cached preview plan instead of rebuilding options.',
        },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of files to replace in. Supports relative paths from path or absolute paths within the allowed workspace.',
        },
        regex: {
          type: 'boolean',
          description: 'Whether search should be treated as a regex pattern',
          default: false,
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether matching should be case sensitive',
          default: false,
        },
        line_start: {
          type: 'number',
          description: 'Optional inclusive starting line number',
        },
        line_end: {
          type: 'number',
          description: 'Optional inclusive ending line number',
        },
        create_backup: {
          type: 'boolean',
          description: 'Whether to create a backup copy before writing each changed file',
          default: false,
        },
        backup_suffix: {
          type: 'string',
          description: 'Optional suffix for backup files, default is .bak',
        },
      },
      required: [],
    },
  },
  {
    name: 'undo_last_replace',
    description: 'Undo the most recent replace_content or replace_content_in_files operation executed in this MCP session.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'update_path_access_policy',
    description: 'Update MCP whitelist or blacklist after explicit user approval. Requires an access_request_id returned by check_path_access.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['add_to_whitelist', 'remove_from_blacklist', 'add_to_blacklist'],
          description: 'The policy update to perform.',
        },
        path: {
          type: 'string',
          description: 'The file or directory path to apply the policy update to.',
        },
        access_request_id: {
          type: 'string',
          description: 'Approval request id returned by check_path_access for this target path.',
        },
      },
      required: ['action', 'path', 'access_request_id'],
    },
  },
];
