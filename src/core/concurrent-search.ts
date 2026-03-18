import pLimit from 'p-limit';
import { SearchOptions, SearchResult, ConcurrentSearchQuery } from '@shared/types';
import { RipgrepSearchEngine } from './ripgrep-wrapper';

export class ConcurrentSearchManager {
  private searchEngine: RipgrepSearchEngine;
  private maxConcurrency: number;

  constructor(searchEngine: RipgrepSearchEngine, maxConcurrency: number) {
    this.searchEngine = searchEngine;
    this.maxConcurrency = Math.max(1, maxConcurrency);
  }

  async concurrentSearch(queries: ConcurrentSearchQuery[]): Promise<SearchResult[]> {
    const limit = pLimit(this.maxConcurrency);

    const searchPromises = queries.map(query =>
      limit(() =>
        this.searchEngine.searchContent({
          pattern: query.pattern,
          path: query.path,
          regex: query.regex,
        })
      )
    );

    const results = await Promise.all(searchPromises);

    // Flatten and deduplicate results
    const allResults = results.flat();
    return this.deduplicateResults(allResults);
  }

  private deduplicateResults(results: SearchResult[]): SearchResult[] {
    const seen = new Set<string>();
    const deduplicated: SearchResult[] = [];

    for (const result of results) {
      const key = `${result.file}:${result.line}:${result.column}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(result);
      }
    }

    return deduplicated;
  }

  updateConcurrency(maxConcurrency: number): void {
    this.maxConcurrency = Math.max(1, maxConcurrency);
  }
}
