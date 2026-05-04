import { describe, it, expect } from "vitest";
import { parseJson, formatJson, compressJson, calcLineCol } from "../src/utils/json";

describe("parseJson", () => {
  it("parses valid JSON object", () => {
    const result = parseJson('{"name":"JsonSight","version":"1.0.0"}');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ name: "JsonSight", version: "1.0.0" });
    }
  });

  it("parses valid JSON array", () => {
    const result = parseJson("[1, 2, 3]");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual([1, 2, 3]);
    }
  });

  it("parses nested JSON", () => {
    const result = parseJson('{"a":{"b":{"c":1}}}');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ a: { b: { c: 1 } } });
    }
  });

  it("parses various types", () => {
    const result = parseJson('{"str":"hello","num":42,"bool":true,"null":null}');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ str: "hello", num: 42, bool: true, null: null });
    }
  });

  it("returns ParseError for malformed JSON (missing brace)", () => {
    const result = parseJson('{"name": "test"');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.line).toBeGreaterThanOrEqual(1);
      expect(result.column).toBeGreaterThanOrEqual(1);
    }
  });

  it("returns ParseError for trailing comma", () => {
    const result = parseJson('{"a":1,}');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.line).toBeGreaterThanOrEqual(1);
    }
  });

  it("returns ParseError for empty string", () => {
    const result = parseJson("");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.line).toBe(1);
      expect(result.column).toBe(1);
      expect(result.position).toBe(0);
    }
  });

  it("returns ParseError for whitespace-only input", () => {
    const result = parseJson("   \n\t  ");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.line).toBe(1);
      expect(result.column).toBe(1);
    }
  });

  it("returns ParseError for completely invalid input", () => {
    const result = parseJson("not json at all");
    expect(result.success).toBe(false);
  });

  it("extracts position from SyntaxError message", () => {
    const json = "{\n  \"name\": \"test\"\n  \"extra\": true\n}";
    const result = parseJson(json);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.line).toBeGreaterThan(1);
    }
  });
});

describe("formatJson", () => {
  it("formats object with 2-space indentation", () => {
    const output = formatJson({ name: "JsonSight", version: "1.0.0" });
    expect(output).toBe('{\n  "name": "JsonSight",\n  "version": "1.0.0"\n}');
  });

  it("formats array with 2-space indentation", () => {
    const output = formatJson([1, 2, 3]);
    expect(output).toBe('[\n  1,\n  2,\n  3\n]');
  });

  it("formats nested structures", () => {
    const output = formatJson({ items: [{ id: 1 }, { id: 2 }] });
    expect(output).toContain('"items"');
    expect(output).toContain('"id"');
  });
});

describe("compressJson", () => {
  it("compresses object to single line", () => {
    const output = compressJson({ name: "JsonSight", version: "1.0.0" });
    expect(output).toBe('{"name":"JsonSight","version":"1.0.0"}');
  });

  it("compresses array to single line", () => {
    const output = compressJson([1, 2, 3]);
    expect(output).toBe("[1,2,3]");
  });

  it("compresses nested structures", () => {
    const output = compressJson({ a: { b: { c: 1 } } });
    expect(output).toBe('{"a":{"b":{"c":1}}}');
  });
});

describe("calcLineCol", () => {
  it("returns line 1, column 1 for position 0", () => {
    const result = calcLineCol("hello", 0);
    expect(result).toEqual({ line: 1, column: 1 });
  });

  it("returns correct column on first line", () => {
    const result = calcLineCol("hello world", 6);
    expect(result).toEqual({ line: 1, column: 7 });
  });

  it("handles position on a newline character", () => {
    const result = calcLineCol("line1\nline2", 5);
    // position 5 is the \n itself
    expect(result).toEqual({ line: 1, column: 6 });
  });

  it("returns correct line and column on middle line", () => {
    const result = calcLineCol("line1\nline2\nline3", 10);
    expect(result).toEqual({ line: 2, column: 5 });
  });

  it("returns correct line and column on last line", () => {
    const result = calcLineCol("line1\nline2\nline3", 14);
    expect(result).toEqual({ line: 3, column: 3 });
  });

  it("handles first character", () => {
    const result = calcLineCol("abc", 0);
    expect(result).toEqual({ line: 1, column: 1 });
  });

  it("handles last character", () => {
    const result = calcLineCol("abc", 3);
    expect(result).toEqual({ line: 1, column: 4 });
  });

  it("handles text with no newlines", () => {
    const result = calcLineCol("abcdef", 3);
    expect(result).toEqual({ line: 1, column: 4 });
  });

  it("handles multiple newlines", () => {
    const result = calcLineCol("\n\n\nafter", 3);
    expect(result).toEqual({ line: 4, column: 1 });
  });
});
