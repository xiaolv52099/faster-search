import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AppConfig, DEFAULT_CONFIG } from '@shared/config';

export class NodeConfigManager {
  private readonly configPath: string;
  private config: AppConfig;

  constructor() {
    this.configPath = path.join(os.homedir(), 'AppData', 'Roaming', 'faster-search', 'config.json');
    this.config = this.loadConfig();
  }

  getConfig(): AppConfig {
    return this.config;
  }

  getSearchConfig() {
    return this.config.search;
  }

  getSystemConfig() {
    return this.config.system;
  }

  getMCPConfig() {
    return this.config.mcp;
  }

  setMCPConfig(config: Partial<AppConfig['mcp']>) {
    this.config = {
      ...this.config,
      mcp: {
        ...this.config.mcp,
        ...config,
      },
    };
    this.saveConfig();
  }

  private loadConfig(): AppConfig {
    try {
      if (!fs.existsSync(this.configPath)) {
        return DEFAULT_CONFIG;
      }

      const raw = fs.readFileSync(this.configPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AppConfig>;
      return this.deepMerge(DEFAULT_CONFIG, parsed);
    } catch {
      return DEFAULT_CONFIG;
    }
  }

  private saveConfig(): void {
    const configDir = path.dirname(this.configPath);
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
  }

  private deepMerge<T>(target: T, source: Partial<T>): T {
    if (!this.isObject(target) || !this.isObject(source)) {
      return (source ?? target) as T;
    }

    const output = { ...target } as Record<string, unknown>;
    for (const [key, value] of Object.entries(source)) {
      const targetValue = output[key];
      output[key] = this.isObject(targetValue) && this.isObject(value)
        ? this.deepMerge(targetValue, value)
        : value;
    }

    return output as T;
  }

  private isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
