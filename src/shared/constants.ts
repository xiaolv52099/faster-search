export const APP_NAME = 'FasterSearch';
export const APP_VERSION = '0.1.0';

// IPC channels
export const IPC_CHANNELS = {
  // Config
  GET_CONFIG: 'config:get',
  SET_CONFIG: 'config:set',
  RESET_CONFIG: 'config:reset',

  // Search
  SEARCH_CONTENT: 'search:content',
  SEARCH_FILES: 'search:files',
  CONCURRENT_SEARCH: 'search:concurrent',
  CANCEL_SEARCH: 'search:cancel',

  // System
  TOGGLE_AUTO_LAUNCH: 'system:toggle-auto-launch',
  GET_AUTO_LAUNCH_STATUS: 'system:get-auto-launch-status',

  // MCP
  START_MCP_SERVER: 'mcp:start',
  STOP_MCP_SERVER: 'mcp:stop',
  GET_MCP_STATUS: 'mcp:get-status',
  GET_MCP_INTEGRATION_CONFIG: 'mcp:get-integration-config',

  // Window
  MINIMIZE_TO_TRAY: 'window:minimize-to-tray',
  SHOW_WINDOW: 'window:show',
  QUIT_APP: 'window:quit',
  SELECT_FOLDER: 'window:select-folder',
} as const;

// Search limits
export const MAX_SEARCH_RESULTS = 1000;
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_CONCURRENCY = 16;
export const MIN_CONCURRENCY = 1;
export const DEFAULT_CONCURRENCY = 4;
