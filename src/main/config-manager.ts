import Store from 'electron-store';
import { AppConfig, DEFAULT_CONFIG } from '@shared/config';

export class ConfigManager {
  private store: Store<AppConfig>;

  constructor() {
    this.store = new Store<AppConfig>({
      defaults: DEFAULT_CONFIG,
      name: 'config',
    });
  }

  getConfig(): AppConfig {
    return this.store.store;
  }

  setConfig(config: Partial<AppConfig>): void {
    // Deep merge with existing config
    const currentConfig = this.getConfig();
    const newConfig = this.deepMerge(currentConfig, config);
    this.store.store = newConfig;
  }

  resetConfig(): void {
    this.store.clear();
    this.store.store = DEFAULT_CONFIG;
  }

  getSearchConfig() {
    return this.store.get('search');
  }

  setSearchConfig(config: Partial<AppConfig['search']>): void {
    const current = this.getSearchConfig();
    this.store.set('search', { ...current, ...config });
  }

  getSystemConfig() {
    return this.store.get('system');
  }

  setSystemConfig(config: Partial<AppConfig['system']>): void {
    const current = this.getSystemConfig();
    this.store.set('system', { ...current, ...config });
  }

  getMCPConfig() {
    return this.store.get('mcp');
  }

  setMCPConfig(config: Partial<AppConfig['mcp']>): void {
    const current = this.getMCPConfig();
    this.store.set('mcp', { ...current, ...config });
  }

  private deepMerge(target: any, source: any): any {
    const output = { ...target };
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target)) {
            Object.assign(output, { [key]: source[key] });
          } else {
            output[key] = this.deepMerge(target[key], source[key]);
          }
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    return output;
  }

  private isObject(item: any): boolean {
    return item && typeof item === 'object' && !Array.isArray(item);
  }
}
