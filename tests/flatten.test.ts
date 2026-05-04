import { describe, it, expect } from "vitest";
import { flattenJson, searchInJson, FlatEntry } from "../src/utils/flatten";

describe("flattenJson", () => {
  it("flattens a simple object", () => {
    const result = flattenJson({ name: "JsonSight", version: "1.0.0" });
    expect(result).toHaveLength(2);
    expect(result).toContainEqual({ path: "$.name", key: "name", value: "JsonSight" });
    expect(result).toContainEqual({ path: "$.version", key: "version", value: "1.0.0" });
  });

  it("flattens a nested object with 3+ levels", () => {
    const result = flattenJson({ a: { b: { c: { d: 1 } } } });
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ path: "$.a.b.c.d", key: "d", value: "1" });
  });

  it("flattens an array", () => {
    const result = flattenJson(["a", "b", "c"]);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ path: "$[0]", key: "[0]", value: "a" });
    expect(result[1]).toEqual({ path: "$[1]", key: "[1]", value: "b" });
    expect(result[2]).toEqual({ path: "$[2]", key: "[2]", value: "c" });
  });

  it("flattens mixed object and array", () => {
    const obj = {
      name: "test",
      items: [{ id: 1 }, { id: 2 }],
    };
    const result = flattenJson(obj);
    expect(result).toContainEqual({ path: "$.name", key: "name", value: "test" });
    expect(result).toContainEqual({ path: "$.items[0].id", key: "id", value: "1" });
    expect(result).toContainEqual({ path: "$.items[1].id", key: "id", value: "2" });
  });

  it("returns empty array for empty object", () => {
    const result = flattenJson({});
    expect(result).toEqual([]);
  });

  it("returns empty array for empty array", () => {
    const result = flattenJson([]);
    expect(result).toEqual([]);
  });

  it("handles null values", () => {
    const result = flattenJson({ a: null, b: { c: null } });
    expect(result).toContainEqual({ path: "$.a", key: "a", value: "null" });
    expect(result).toContainEqual({ path: "$.b.c", key: "c", value: "null" });
  });

  it("handles null input", () => {
    const result = flattenJson(null);
    expect(result).toEqual([{ path: "$", key: "", value: "null" }]);
  });

  it("handles undefined input", () => {
    const result = flattenJson(undefined);
    expect(result).toEqual([{ path: "$", key: "", value: "null" }]);
  });

  it("handles boolean values", () => {
    const result = flattenJson({ a: true, b: false });
    expect(result).toContainEqual({ path: "$.a", key: "a", value: "true" });
    expect(result).toContainEqual({ path: "$.b", key: "b", value: "false" });
  });

  it("handles numbers (integer, float, negative, zero)", () => {
    const result = flattenJson({ int: 42, float: 3.14, neg: -5, zero: 0 });
    expect(result).toContainEqual({ path: "$.int", key: "int", value: "42" });
    expect(result).toContainEqual({ path: "$.float", key: "float", value: "3.14" });
    expect(result).toContainEqual({ path: "$.neg", key: "neg", value: "-5" });
    expect(result).toContainEqual({ path: "$.zero", key: "zero", value: "0" });
  });

  it("handles complex nested structure", () => {
    const obj = {
      users: [
        { name: "Alice", scores: [90, 95] },
        { name: "Bob", scores: [85] },
      ],
    };
    const result = flattenJson(obj);
    expect(result).toContainEqual({ path: "$.users[0].name", key: "name", value: "Alice" });
    expect(result).toContainEqual({ path: "$.users[0].scores[0]", key: "[0]", value: "90" });
    expect(result).toContainEqual({ path: "$.users[0].scores[1]", key: "[1]", value: "95" });
    expect(result).toContainEqual({ path: "$.users[1].name", key: "name", value: "Bob" });
    expect(result).toContainEqual({ path: "$.users[1].scores[0]", key: "[0]", value: "85" });
  });
});

describe("searchInJson", () => {
  const flat: FlatEntry[] = [
    { path: "$.name", key: "name", value: "JsonSight" },
    { path: "$.version", key: "version", value: "1.0.0" },
    { path: "$.author.name", key: "name", value: "Alice" },
    { path: "$.author.email", key: "email", value: "alice@example.com" },
    { path: "$.tags[0]", key: "[0]", value: "json" },
    { path: "$.tags[1]", key: "[1]", value: "tool" },
  ];

  it("matches key name", () => {
    const result = searchInJson(flat, "name");
    expect(result).toContain("$.name");
    expect(result).toContain("$.author.name");
  });

  it("matches value content", () => {
    const result = searchInJson(flat, "json");
    expect(result).toContain("$.name");
    expect(result).toContain("$.tags[0]");
  });

  it("returns empty array for no match", () => {
    const result = searchInJson(flat, "zzz_not_found");
    expect(result).toEqual([]);
  });

  it("matches case insensitive", () => {
    const result = searchInJson(flat, "ALICE");
    expect(result).toContain("$.author.name");
    expect(result).toContain("$.author.email");
  });

  it("matches substrings in values", () => {
    const result = searchInJson(flat, "1.0");
    expect(result).toContain("$.version");
  });
});

describe("searchInJson with Chinese characters", () => {
  it("matches Chinese characters in value", () => {
    const flat = flattenJson({ 名称: "测试", 类型: "json工具" });
    const result = searchInJson(flat, "测试");
    expect(result).toContain("$.名称");
  });

  it("matches Chinese characters in key", () => {
    const flat = flattenJson({ 名称: "hello" });
    const result = searchInJson(flat, "名称");
    expect(result).toContain("$.名称");
  });
});
