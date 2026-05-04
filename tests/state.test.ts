import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  createAppState,
  updateText,
  updateSearch,
  toggleExpand,
  getFormatted,
  createSmartDebouncer,
  type AppState,
} from "../src/state";

describe("createAppState", () => {
  it("returns correct initial state", () => {
    const state = createAppState();
    expect(state.rawText).toBe("");
    expect(state.parsedJson).toBeNull();
    expect(state.parseError).toBeNull();
    expect(state.expandedPaths).toEqual(new Set());
    expect(state.searchQuery).toBe("");
    expect(state.searchResults).toEqual([]);
    expect(state.lastValidJson).toBeNull();
    expect(state.flatEntries).toEqual([]);
  });
});

describe("updateText", () => {
  let state: AppState;

  beforeEach(() => {
    state = createAppState();
  });

  it("with valid JSON populates parsedJson, lastValidJson, flatEntries", () => {
    const next = updateText(state, '{"name":"JsonSight"}');
    expect(next.parsedJson).toEqual({ name: "JsonSight" });
    expect(next.lastValidJson).toEqual({ name: "JsonSight" });
    expect(next.parseError).toBeNull();
    expect(next.flatEntries).toHaveLength(1);
    expect(next.flatEntries[0]).toEqual({
      path: "$.name",
      key: "name",
      value: "JsonSight",
    });
  });

  it("with invalid JSON sets parseError, keeps lastValidJson unchanged", () => {
    const withValid = updateText(state, '{"a":1}');
    expect(withValid.lastValidJson).toEqual({ a: 1 });

    const withInvalid = updateText(withValid, '{"a":1');
    expect(withInvalid.parsedJson).toBeNull();
    expect(withInvalid.parseError).toContain("Line");
    expect(withInvalid.parseError).toContain("Column");
    expect(withInvalid.parseError).toContain("Line 1, Column 7");
    expect(withInvalid.lastValidJson).toEqual({ a: 1 });
  });

  it("with valid JSON after invalid: lastValidJson updates to new value", () => {
    const afterInvalid = updateText(state, '{"a":1');
    expect(afterInvalid.lastValidJson).toBeNull();

    const afterValid = updateText(afterInvalid, '{"b":2}');
    expect(afterValid.lastValidJson).toEqual({ b: 2 });
    expect(afterValid.parsedJson).toEqual({ b: 2 });
    expect(afterValid.parseError).toBeNull();
  });

  it("with empty string: returns ParseError", () => {
    const next = updateText(state, "");
    expect(next.parsedJson).toBeNull();
    expect(next.parseError).toContain("Line 1, Column 1");
    expect(next.parseError).toContain("Empty input");
  });
});

describe("updateSearch", () => {
  let state: AppState;

  beforeEach(() => {
    state = createAppState();
    state = updateText(state, '{"name":"JsonSight","version":"1.0.0","author":{"name":"Alice"}}');
  });

  it("with query finds matching paths", () => {
    const next = updateSearch(state, "name");
    expect(next.searchQuery).toBe("name");
    expect(next.searchResults).toContain("$.name");
    expect(next.searchResults).toContain("$.author.name");
  });

  it("empty query clears results", () => {
    const withResults = updateSearch(state, "name");
    expect(withResults.searchResults.length).toBeGreaterThan(0);

    const cleared = updateSearch(withResults, "");
    expect(cleared.searchQuery).toBe("");
    expect(cleared.searchResults).toEqual([]);
  });

  it("whitespace-only query clears results", () => {
    const withResults = updateSearch(state, "name");
    const cleared = updateSearch(withResults, "   ");
    expect(cleared.searchQuery).toBe("");
    expect(cleared.searchResults).toEqual([]);
  });
});

describe("toggleExpand", () => {
  let state: AppState;

  beforeEach(() => {
    state = createAppState();
  });

  it("adds path, then removes on second call", () => {
    const added = toggleExpand(state, "$.items");
    expect(added.expandedPaths.has("$.items")).toBe(true);

    const removed = toggleExpand(added, "$.items");
    expect(removed.expandedPaths.has("$.items")).toBe(false);
  });

  it("preserves other paths", () => {
    const first = toggleExpand(state, "$.a");
    const second = toggleExpand(first, "$.b");
    const third = toggleExpand(second, "$.c");

    expect(third.expandedPaths.has("$.a")).toBe(true);
    expect(third.expandedPaths.has("$.b")).toBe(true);
    expect(third.expandedPaths.has("$.c")).toBe(true);

    const afterRemove = toggleExpand(third, "$.b");
    expect(afterRemove.expandedPaths.has("$.a")).toBe(true);
    expect(afterRemove.expandedPaths.has("$.b")).toBe(false);
    expect(afterRemove.expandedPaths.has("$.c")).toBe(true);
  });

  it("returns a new Set (immutable)", () => {
    const original = state.expandedPaths;
    const next = toggleExpand(state, "$.x");
    expect(next.expandedPaths).not.toBe(original);
  });
});

describe("getFormatted", () => {
  it("returns formatted JSON string", () => {
    const state = updateText(createAppState(), '{"name":"JsonSight","version":"1.0.0"}');
    const formatted = getFormatted(state);
    expect(formatted).toBe('{\n  "name": "JsonSight",\n  "version": "1.0.0"\n}');
  });

  it("returns null when no valid JSON", () => {
    const state = createAppState();
    expect(getFormatted(state)).toBeNull();
  });

  it("returns last valid JSON after a failed parse", () => {
    let state = createAppState();
    state = updateText(state, '{"a":1}');
    state = updateText(state, 'bad json');
    const formatted = getFormatted(state);
    expect(formatted).toBe('{\n  "a": 1\n}');
  });
});

describe("createSmartDebouncer", () => {
  let calls: string[];

  beforeEach(() => {
    vi.useFakeTimers();
    calls = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("immediate call for small text (<10KB)", () => {
    const debouncer = createSmartDebouncer((text) => {
      calls.push(text);
    });

    debouncer.update("small");
    expect(calls).toEqual(["small"]);
  });

  it("delayed call for medium text", () => {
    const debouncer = createSmartDebouncer((text) => {
      calls.push(text);
    });

    const mediumText = "x".repeat(11 * 1024);
    debouncer.update(mediumText);
    expect(calls).toEqual([]);

    vi.advanceTimersByTime(199);
    expect(calls).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(calls).toEqual([mediumText]);
  });

  it("flush fires pending immediately", () => {
    const debouncer = createSmartDebouncer((text) => {
      calls.push(text);
    });

    const mediumText = "x".repeat(11 * 1024);
    debouncer.update(mediumText);
    expect(calls).toEqual([]);

    debouncer.flush();
    expect(calls).toEqual([mediumText]);
  });

  it("cancel prevents pending call", () => {
    const debouncer = createSmartDebouncer((text) => {
      calls.push(text);
    });

    const mediumText = "x".repeat(11 * 1024);
    debouncer.update(mediumText);
    debouncer.cancel();

    vi.advanceTimersByTime(500);
    expect(calls).toEqual([]);
  });

  it("multiple rapid updates only fire last one", () => {
    const debouncer = createSmartDebouncer((text) => {
      calls.push(text);
    });

    const mediumText = "x".repeat(11 * 1024);

    debouncer.update(mediumText + "1");
    debouncer.update(mediumText + "2");
    debouncer.update(mediumText + "3");

    vi.advanceTimersByTime(200);
    expect(calls).toEqual([mediumText + "3"]);
    expect(calls).toHaveLength(1);
  });
});
