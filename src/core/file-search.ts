import { SearchEngine, SearchOptions, SearchResult, FileSearchOptions } from '@shared/types';
import { RipgrepSearchEngine } from './ripgrep-wrapper';

/**
 * File search implementation with extensibility for future integrations
 * (e.g., Everything on Windows, mdfind on macOS)
 */
export class FileSearchEngine {
  private searchEngine: SearchEngine;

  constructor(searchEngine: SearchEngine) {
    this.searchEngine = searchEngine;
  }

  async searchFiles(options: FileSearchOptions): Promise<string[]> {
    return this.searchEngine.searchFiles(options);
  }

  // Placeholder for future fast file search integration
  // async searchFilesFast(options: FileSearchOptions): Promise<string[]> {
  //   if (process.platform === 'win32') {
  //     // Use Everything SDK
  //   } else if (process.platform === 'darwin') {
  //     // Use mdfind (Spotlight)
  //   }
  //   // Fallback to ripgrep
  //   return this.searchFiles(options);
  // }
}
