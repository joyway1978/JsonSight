import { parseJson, formatJson } from './utils/json';
import { flattenJson, searchInJson, type FlatEntry } from './utils/flatten';

export interface AppState {
  rawText: string;
  parsedJson: unknown | null;
  parseError: string | null;
  errorDetail: { line: number; column: number; message: string } | null;
  expandedPaths: Set<string>;
  searchQuery: string;
  searchResults: string[];
  lastValidJson: unknown | null;
  flatEntries: FlatEntry[];
}

export function createAppState(): AppState {
  return {
    rawText: '',
    parsedJson: null,
    parseError: null,
    errorDetail: null,
    expandedPaths: new Set(),
    searchQuery: '',
    searchResults: [],
    lastValidJson: null,
    flatEntries: [],
  };
}

export function updateText(state: AppState, text: string): AppState {
  const result = parseJson(text);
  if (result.success) {
    const flatEntries = flattenJson(result.data);
    return {
      ...state,
      rawText: text,
      parsedJson: result.data,
      parseError: null,
      errorDetail: null,
      lastValidJson: result.data,
      flatEntries,
      searchResults: state.searchQuery
        ? searchInJson(flatEntries, state.searchQuery)
        : [],
    };
  } else {
    return {
      ...state,
      rawText: text,
      parsedJson: null,
      parseError: `Line ${result.line}, Column ${result.column}: ${result.message}`,
      errorDetail: { line: result.line, column: result.column, message: result.message },
      searchResults: [],
    };
  }
}

export function updateSearch(state: AppState, query: string): AppState {
  if (!query.trim()) {
    return { ...state, searchQuery: '', searchResults: [] };
  }
  return {
    ...state,
    searchQuery: query,
    searchResults: searchInJson(state.flatEntries, query),
  };
}

export function toggleExpand(state: AppState, path: string): AppState {
  const next = new Set(state.expandedPaths);
  if (next.has(path)) {
    next.delete(path);
  } else {
    next.add(path);
  }
  return { ...state, expandedPaths: next };
}

export function getFormatted(state: AppState): string | null {
  if (state.lastValidJson === null) return null;
  return formatJson(state.lastValidJson);
}

export function createSmartDebouncer(
  onUpdate: (text: string) => void
): { update: (text: string) => void; flush: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingText: string | null = null;

  function getDelay(text: string): number {
    const size = new Blob([text]).size;
    if (size < 10 * 1024) return 0;
    if (size < 100 * 1024) return 200;
    return 500;
  }

  return {
    update(text: string) {
      pendingText = text;
      if (timer !== null) clearTimeout(timer);
      const delay = getDelay(text);
      if (delay === 0) {
        onUpdate(text);
        pendingText = null;
      } else {
        timer = setTimeout(() => {
          try {
            if (pendingText !== null) {
              onUpdate(pendingText);
              pendingText = null;
            }
          } finally {
            timer = null;
          }
        }, delay);
      }
    },
    flush() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      if (pendingText !== null) {
        onUpdate(pendingText);
        pendingText = null;
      }
    },
    cancel() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      pendingText = null;
    },
  };
}
