import type { JsonIndentOption, JsonValidationResult } from '../types/playground';

/**
 * Recursively sorts object keys alphabetically while preserving array order.
 */
export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Computes total key/element count and maximum nesting depth of a parsed JSON value.
 */
export function computeJsonStats(value: unknown): { keys: number; depth: number } {
  let keys = 0;

  function walk(node: unknown, currentDepth: number): number {
    if (Array.isArray(node)) {
      let maxDepth = currentDepth;
      for (const item of node) {
        const d = walk(item, currentDepth + 1);
        if (d > maxDepth) maxDepth = d;
      }
      return maxDepth;
    }
    if (node !== null && typeof node === 'object') {
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      let maxDepth = currentDepth;
      for (const [, v] of entries) {
        const d = walk(v, currentDepth + 1);
        if (d > maxDepth) maxDepth = d;
      }
      return maxDepth;
    }
    return currentDepth;
  }

  const depth = value !== null && typeof value === 'object' ? walk(value, 1) : 0;
  return { keys, depth };
}

/**
 * Converts a 0-based character offset into 1-based line and column numbers.
 */
export function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
      lastNewline = i;
    }
  }
  return {
    line,
    column: clamped - lastNewline,
  };
}

/**
 * Extracts 1-based line and column numbers from browser JSON.parse SyntaxError messages.
 */
export function extractJsonErrorPosition(
  message: string,
  input: string,
): { line?: number; column?: number } {
  // Modern V8 / Chromium format: "... at line 3 column 12" or "(line 3 column 12)"
  const lineColMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  // Older V8 format: "... at position 42"
  const posMatch = /position\s+(\d+)/i.exec(message);
  if (posMatch) {
    return offsetToLineColumn(input, Number(posMatch[1]));
  }

  // Unexpected end of JSON input -> point to end of input
  if (/unexpected end/i.test(message)) {
    return offsetToLineColumn(input, input.length);
  }

  return {};
}

/**
 * Validates and formats raw JSON text according to indent and key-sorting options.
 */
export function validateAndFormatJson(
  input: string,
  indent: JsonIndentOption,
  sortKeys: boolean,
): JsonValidationResult {
  if (!input.trim()) {
    return {
      valid: false,
      formatted: '',
      errorMessage: 'Input is empty. Paste JSON or load a sample to validate.',
    };
  }

  try {
    const rawParsed: unknown = JSON.parse(input);
    const normalized = sortKeys ? sortJsonKeys(rawParsed) : rawParsed;
    const space = indent === 'min' ? 0 : Number(indent);
    const formatted = JSON.stringify(normalized, null, space);
    const stats = computeJsonStats(normalized);
    const bytes = new TextEncoder().encode(formatted).length;

    return {
      valid: true,
      formatted,
      parsed: normalized,
      stats: {
        ...stats,
        bytes,
      },
    };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Invalid JSON syntax';
    const { line, column } = extractJsonErrorPosition(rawMessage, input);
    return {
      valid: false,
      formatted: '',
      errorMessage: rawMessage,
      errorLine: line,
      errorColumn: column,
    };
  }
}

/**
 * Builds a clean JSONPath string from a list of property keys and array indices.
 */
export function formatJsonPath(segments: Array<string | number>): string {
  let path = '$';
  for (const segment of segments) {
    if (typeof segment === 'number') {
      path += `[${segment}]`;
    } else if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(segment)) {
      path += `.${segment}`;
    } else {
      const escaped = segment.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      path += `["${escaped}"]`;
    }
  }
  return path;
}
