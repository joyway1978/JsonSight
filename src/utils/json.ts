export interface ParseSuccess {
  success: true;
  data: unknown;
}

export interface ParseError {
  success: false;
  line: number;
  column: number;
  position: number;
  message: string;
}

export type ParseResult = ParseSuccess | ParseError;

export function parseJson(text: string): ParseResult {
  if (text.trim() === "") {
    return { success: false, line: 1, column: 1, position: 0, message: "Empty input" };
  }

  try {
    const data = JSON.parse(text);
    return { success: true, data };
  } catch (err) {
    if (err instanceof SyntaxError) {
      const message = err.message;

      const posMatch = message.match(/position\s+(\d+)/i);
      if (posMatch) {
        const position = parseInt(posMatch[1], 10);
        const { line, column } = calcLineCol(text, position);
        return { success: false, line, column, position, message };
      }

      const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
      if (lineColMatch) {
        const line = parseInt(lineColMatch[1], 10);
        const column = parseInt(lineColMatch[2], 10);
        return { success: false, line, column, position: 0, message };
      }

      return { success: false, line: 1, column: 1, position: 0, message };
    }

    return { success: false, line: 1, column: 1, position: 0, message: "Unknown parse error" };
  }
}

export function formatJson(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

export function compressJson(data: unknown): string {
  return JSON.stringify(data);
}

export function calcLineCol(
  text: string,
  position: number
): { line: number; column: number } {
  const before = text.slice(0, position);
  const lines = before.split("\n");
  const line = lines.length;
  const column = lines[lines.length - 1].length + 1;
  return { line, column };
}
