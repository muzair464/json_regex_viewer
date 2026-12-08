import type {
  RegexCaptureGroup,
  RegexExecutionResult,
  RegexFlag,
  RegexMatchItem,
} from '../types/playground';

export interface RegexWorkerRequest {
  requestId: number;
  pattern: string;
  flags: RegexFlag[];
  testText: string;
  replaceEnabled: boolean;
  replacePattern: string;
}

export interface RegexWorkerResponse {
  requestId: number;
  result: RegexExecutionResult;
}

const MAX_MATCHES = 500;

type RegExpExecWithIndices = RegExpExecArray & {
  indices?: Array<[number, number] | undefined> & {
    groups?: Record<string, [number, number] | undefined>;
  };
};

/**
 * Executes a regular expression synchronously with capture group indices and safety limits.
 * Used both inside the Web Worker and as a synchronous fallback in non-worker environments.
 */
export function executeRegexSync(params: Omit<RegexWorkerRequest, 'requestId'>): RegexExecutionResult {
  const startTime = performance.now();
  const { pattern, flags, testText, replaceEnabled, replacePattern } = params;

  if (!pattern) {
    return {
      valid: true,
      timedOut: false,
      matches: [],
      replacedText: replaceEnabled ? testText : undefined,
      durationMs: Math.round((performance.now() - startTime) * 100) / 100,
    };
  }

  const baseFlags = Array.from(new Set(flags)).join('');
  let compiled: RegExp;
  let hasIndices = false;

  try {
    // Validate base pattern & flags first
    compiled = new RegExp(pattern, baseFlags);
  } catch (err) {
    return {
      valid: false,
      timedOut: false,
      error: err instanceof Error ? err.message : 'Invalid regular expression',
      matches: [],
      durationMs: Math.round((performance.now() - startTime) * 100) / 100,
    };
  }

  // Try enabling the ES2022 'd' (hasIndices) flag to pinpoint capture group positions
  try {
    compiled = new RegExp(pattern, `${baseFlags}d`);
    hasIndices = true;
  } catch {
    hasIndices = false;
  }

  const matches: RegexMatchItem[] = [];
  let truncated = false;
  const isGlobal = flags.includes('g');

  const extractGroups = (m: RegExpExecWithIndices): RegexCaptureGroup[] => {
    const namedEntries = m.groups ? Object.entries(m.groups) : [];
    const groups: RegexCaptureGroup[] = [];

    for (let i = 1; i < m.length; i++) {
      const val = m[i];
      const range = hasIndices && m.indices ? m.indices[i] : undefined;
      let groupName: string | undefined;

      if (namedEntries.length > 0 && hasIndices && m.indices?.groups) {
        for (const [n, nRange] of namedEntries) {
          const indicesRange = m.indices.groups[n];
          if (
            indicesRange &&
            range &&
            indicesRange[0] === range[0] &&
            indicesRange[1] === range[1] &&
            m.groups?.[n] === val
          ) {
            groupName = n;
            break;
          }
        }
      } else if (namedEntries.length > 0) {
        const matchedEntry = namedEntries.find(([, nVal]) => nVal === val);
        if (matchedEntry) {
          groupName = matchedEntry[0];
        }
      }

      groups.push({
        index: i,
        name: groupName,
        value: val,
        start: range?.[0],
        end: range?.[1],
      });
    }

    return groups;
  };

  if (isGlobal) {
    let m: RegExpExecWithIndices | null;
    while ((m = compiled.exec(testText) as RegExpExecWithIndices | null) !== null) {
      if (matches.length >= MAX_MATCHES) {
        truncated = true;
        break;
      }

      const value = m[0];
      const start = m.index;
      const end = start + value.length;

      matches.push({
        matchIndex: matches.length,
        start,
        end,
        value,
        groups: extractGroups(m),
      });

      // Prevent infinite loops on zero-length matches (e.g., /^/gm or /a*/g)
      if (value.length === 0) {
        if (compiled.lastIndex >= testText.length) {
          break;
        }
        compiled.lastIndex += 1;
      }
    }
  } else {
    const m = compiled.exec(testText) as RegExpExecWithIndices | null;
    if (m) {
      matches.push({
        matchIndex: 0,
        start: m.index,
        end: m.index + m[0].length,
        value: m[0],
        groups: extractGroups(m),
      });
    }
  }

  let replacedText: string | undefined;
  if (replaceEnabled) {
    try {
      const replaceRegex = new RegExp(pattern, baseFlags);
      replacedText = testText.replace(replaceRegex, replacePattern);
    } catch {
      replacedText = testText;
    }
  }

  return {
    valid: true,
    timedOut: false,
    matches,
    replacedText,
    durationMs: Math.round((performance.now() - startTime) * 100) / 100,
    truncated,
  };
}
