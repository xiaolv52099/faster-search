export interface AppConfig {
  search: SearchConfig;
  system: SystemConfig;
  mcp: MCPConfig;
}

export interface SearchConfig {
  maxConcurrency: number;
  fileTypes: {
    include: string[];
    exclude: string[];
  };
  ignoreDirs: string[];
}

export interface SystemConfig {
  autoLaunch: boolean;
  minimizeToTray: boolean;
  closeToTray: boolean;
  language: 'zh-CN' | 'en-US';
}

export interface MCPConfig {
  enabled: boolean;
  port: number;
  actualPort?: number;
  allowedWorkspaces: string[];
  blockedPaths: string[];
}

export const DEFAULT_CONFIG: AppConfig = {
  search: {
    maxConcurrency: 0,
    fileTypes: {
      include: [
        '*.js', '*.ts', '*.jsx', '*.tsx',
        '*.py', '*.java', '*.go', '*.rs',
        '*.cpp', '*.c', '*.h', '*.hpp',
        '*.cs', '*.php', '*.rb', '*.swift',
        '*.kt', '*.scala', '*.sh', '*.bash',
        '*.json', '*.yaml', '*.yml', '*.toml',
        '*.xml', '*.ini', '*.conf',
        '*.md', '*.txt',
        '*.html', '*.css', '*.scss', '*.less',
        '*.vue', '*.svelte',
      ],
      exclude: [
        '*.log', '*.bin', '*.exe', '*.dll',
        '*.so', '*.dylib', '*.o', '*.a',
        '*.jpg', '*.png', '*.gif', '*.ico',
        '*.pdf', '*.zip', '*.tar', '*.gz',
      ],
    },
    ignoreDirs: [
      'node_modules', '.git', '.svn',
      'dist', 'build', 'target',
      '.next', '.nuxt', '__pycache__',
      'vendor', 'coverage', '.cache',
    ],
  },
  system: {
    autoLaunch: false,
    minimizeToTray: true,
    closeToTray: true,
    language: 'zh-CN',
  },
  mcp: {
    enabled: true,
    port: 3000,
    allowedWorkspaces: [],
    blockedPaths: [],
  },
};
