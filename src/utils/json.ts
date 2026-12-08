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
 * Computes total key count and maximum container nesting depth of a parsed JSON value.
 */
export function computeJsonStats(value: unknown): { keys: number; depth: number } {
  let keys = 0;

  function walk(node: unknown, currentDepth: number): number {
    if (Array.isArray(node)) {
      let maxDepth = currentDepth;
      for (const item of node) {
        if (item !== null && typeof item === 'object') {
          const d = walk(item, currentDepth + 1);
          if (d > maxDepth) maxDepth = d;
        }
      }
      return maxDepth;
    }
    if (node !== null && typeof node === 'object') {
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      let maxDepth = currentDepth;
      for (const [, v] of entries) {
        if (v !== null && typeof v === 'object') {
          const d = walk(v, currentDepth + 1);
          if (d > maxDepth) maxDepth = d;
        }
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
 * Deterministic lightweight JSON scanner to locate the first syntax error offset
 * when the runtime's JSON.parse SyntaxError omits position/line metadata (e.g. modern V8).
 */
function findJsonErrorOffset(input: string): number {
  let i = 0;
  const len = input.length;

  const skipWs = () => {
    while (i < len) {
      const ch = input.charCodeAt(i);
      if (ch === 32 || ch === 9 || ch === 10 || ch === 13) {
        i++;
      } else {
        break;
      }
    }
  };

  const parseString = (): boolean => {
    if (input[i] !== '"') return false;
    i++;
    while (i < len) {
      const ch = input.charCodeAt(i);
      if (ch === 34) {
        i++;
        return true;
      }
      if (ch === 92) {
        i++;
        if (i >= len) return false;
        const esc = input[i];
        if (esc === 'u') {
          i++;
          for (let h = 0; h < 4; h++) {
            if (i >= len || !/[0-9a-fA-F]/.test(input[i])) return false;
            i++;
          }
          continue;
        }
        if (!'"\\/bfnrt'.includes(esc)) return false;
        i++;
        continue;
      }
      if (ch < 0x20) return false;
      i++;
    }
    return false;
  };

  const parseNumber = (): boolean => {
    const start = i;
    if (input[i] === '-') i++;
    if (i >= len) return false;
    if (input[i] === '0') {
      i++;
    } else if (input[i] >= '1' && input[i] <= '9') {
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    } else {
      i = start;
      return false;
    }
    if (input[i] === '.') {
      i++;
      if (i >= len || input[i] < '0' || input[i] > '9') return false;
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    }
    if (input[i] === 'e' || input[i] === 'E') {
      i++;
      if (input[i] === '+' || input[i] === '-') i++;
      if (i >= len || input[i] < '0' || input[i] > '9') return false;
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    }
    return true;
  };

  const parseValue = (): boolean => {
    skipWs();
    if (i >= len) return false;
    const ch = input[i];
    if (ch === '"') return parseString();
    if (ch === '{') {
      i++;
      skipWs();
      if (input[i] === '}') {
        i++;
        return true;
      }
      while (true) {
        skipWs();
        if (!parseString()) return false;
        skipWs();
        if (input[i] !== ':') return false;
        i++;
        if (!parseValue()) return false;
        skipWs();
        if (input[i] === ',') {
          i++;
          continue;
        }
        if (input[i] === '}') {
          i++;
          return true;
        }
        return false;
      }
    }
    if (ch === '[') {
      i++;
      skipWs();
      if (input[i] === ']') {
        i++;
        return true;
      }
      while (true) {
        if (!parseValue()) return false;
        skipWs();
        if (input[i] === ',') {
          i++;
          continue;
        }
        if (input[i] === ']') {
          i++;
          return true;
        }
        return false;
      }
    }
    if (input.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (input.startsWith('false', i)) {
      i += 5;
      return true;
    }
    if (input.startsWith('null', i)) {
      i += 4;
      return true;
    }
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      return parseNumber();
    }
    return false;
  };

  if (!parseValue()) {
    return i;
  }
  skipWs();
  return i;
}

/**
 * Extracts 1-based line and column numbers from JSON.parse SyntaxError messages,
 * falling back to our deterministic scanner when runtimes omit line/column details.
 */
export function extractJsonErrorPosition(
  message: string,
  input: string,
): { line?: number; column?: number } {
  const lineColMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  const posMatch = /position\s+(\d+)/i.exec(message);
  if (posMatch) {
    return offsetToLineColumn(input, Number(posMatch[1]));
  }

  const scannedOffset = findJsonErrorOffset(input);
  return offsetToLineColumn(input, scannedOffset);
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
