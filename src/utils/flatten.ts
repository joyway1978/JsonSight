export interface FlatEntry {
  path: string;
  key: string;
  value: string;
}

const MAX_DEPTH = 100;

export function flattenJson(
  obj: unknown,
  prefix = "$"
): FlatEntry[] {
  if (obj === null || obj === undefined) {
    return [{ path: prefix, key: "", value: "null" }];
  }
  if (typeof obj === "boolean") {
    return [{ path: prefix, key: "", value: String(obj) }];
  }
  if (typeof obj === "number") {
    return [{ path: prefix, key: "", value: String(obj) }];
  }
  if (typeof obj === "string") {
    return [{ path: prefix, key: "", value: obj }];
  }
  return flattenInternal(obj, prefix, 0);
}

function flattenInternal(
  obj: unknown,
  prefix: string,
  depth: number
): FlatEntry[] {
  if (depth > MAX_DEPTH) {
    return [];
  }

  if (obj === null || obj === undefined) {
    return [{ path: prefix, key: extractKey(prefix), value: "null" }];
  }

  if (typeof obj === "boolean") {
    return [{ path: prefix, key: extractKey(prefix), value: String(obj) }];
  }

  if (typeof obj === "number") {
    return [{ path: prefix, key: extractKey(prefix), value: String(obj) }];
  }

  if (typeof obj === "string") {
    return [{ path: prefix, key: extractKey(prefix), value: obj }];
  }

  if (Array.isArray(obj)) {
    if (obj.length === 0) {
      return [];
    }
    const result: FlatEntry[] = [];
    for (let i = 0; i < obj.length; i++) {
      result.push(
        ...flattenInternal(obj[i], `${prefix}[${i}]`, depth + 1)
      );
    }
    return result;
  }

  if (typeof obj === "object") {
    const keys = Object.keys(obj as Record<string, unknown>);
    if (keys.length === 0) {
      return [];
    }
    const result: FlatEntry[] = [];
    for (const key of keys) {
      const value = (obj as Record<string, unknown>)[key];
      result.push(
        ...flattenInternal(value, `${prefix}.${key}`, depth + 1)
      );
    }
    return result;
  }

  return [{ path: prefix, key: extractKey(prefix), value: String(obj) }];
}

function extractKey(path: string): string {
  const lastBracket = path.lastIndexOf("[");
  if (lastBracket !== -1 && path.endsWith("]")) {
    return path.slice(lastBracket);
  }
  const lastDot = path.lastIndexOf(".");
  if (lastDot !== -1) {
    return path.slice(lastDot + 1);
  }
  return "";
}

export function searchInJson(
  flat: FlatEntry[],
  query: string
): string[] {
  const lower = query.toLowerCase();
  const pathSet = new Set<string>();
  for (const entry of flat) {
    if (
      entry.key.toLowerCase().includes(lower) ||
      entry.value.toLowerCase().includes(lower)
    ) {
      pathSet.add(entry.path);
    }
  }
  return Array.from(pathSet);
}
