/** Global & scoped search (contract §9 Search). */
import { http } from '../client';
import type { SearchResults, SearchSuggestions } from '../types';

export const searchApi = {
  global: (q: string, types?: string, limit?: number) =>
    http.get<SearchResults>('/search', { query: { q, types, limit } }),
  suggest: (q: string, type?: 'paths' | 'challenges' | 'users') =>
    http.get<SearchSuggestions>('/search/suggest', { query: { q, type } }),
};
