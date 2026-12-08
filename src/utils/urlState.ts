import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { DEFAULT_WORKSPACE_STATE } from '../constants/samples';
import type {
  JsonIndentOption,
  JsonOutputView,
  PlaygroundMode,
  RegexFlag,
  WorkspaceState,
} from '../types/playground';

const HASH_PREFIX = 's=';
const MAX_URL_PARAM_LENGTH = 24000;
const VALID_FLAGS: ReadonlySet<RegexFlag> = new Set(['g', 'i', 'm', 's', 'u']);
const VALID_INDENTS: ReadonlySet<JsonIndentOption> = new Set(['2', '4', 'min']);
const VALID_VIEWS: ReadonlySet<JsonOutputView> = new Set(['formatted', 'tree']);
const VALID_MODES: ReadonlySet<PlaygroundMode> = new Set(['json', 'regex']);

/**
 * Validates and normalizes an untrusted workspace payload so corrupted URLs or storage never crash the UI.
 */
export function sanitizeWorkspaceState(raw: unknown): WorkspaceState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const activeMode: PlaygroundMode = VALID_MODES.has(obj.activeMode as PlaygroundMode)
    ? (obj.activeMode as PlaygroundMode)
    : DEFAULT_WORKSPACE_STATE.activeMode;

  const rawJson = (obj.json && typeof obj.json === 'object' ? obj.json : {}) as Record<string, unknown>;
  const rawRegex = (obj.regex && typeof obj.regex === 'object' ? obj.regex : {}) as Record<string, unknown>;

  const flags = Array.isArray(rawRegex.flags)
    ? Array.from(
        new Set(
          rawRegex.flags.filter((f): f is RegexFlag => typeof f === 'string' && VALID_FLAGS.has(f as RegexFlag)),
        ),
      )
    : DEFAULT_WORKSPACE_STATE.regex.flags;

  return {
    version: 1,
    activeMode,
    json: {
      input: typeof rawJson.input === 'string' ? rawJson.input : DEFAULT_WORKSPACE_STATE.json.input,
      indent: VALID_INDENTS.has(rawJson.indent as JsonIndentOption)
        ? (rawJson.indent as JsonIndentOption)
        : DEFAULT_WORKSPACE_STATE.json.indent,
      sortKeys: typeof rawJson.sortKeys === 'boolean' ? rawJson.sortKeys : DEFAULT_WORKSPACE_STATE.json.sortKeys,
      outputView: VALID_VIEWS.has(rawJson.outputView as JsonOutputView)
        ? (rawJson.outputView as JsonOutputView)
        : DEFAULT_WORKSPACE_STATE.json.outputView,
    },
    regex: {
      pattern: typeof rawRegex.pattern === 'string' ? rawRegex.pattern : DEFAULT_WORKSPACE_STATE.regex.pattern,
      flags,
      testText: typeof rawRegex.testText === 'string' ? rawRegex.testText : DEFAULT_WORKSPACE_STATE.regex.testText,
      replaceEnabled:
        typeof rawRegex.replaceEnabled === 'boolean'
          ? rawRegex.replaceEnabled
          : DEFAULT_WORKSPACE_STATE.regex.replaceEnabled,
      replacePattern:
        typeof rawRegex.replacePattern === 'string'
          ? rawRegex.replacePattern
          : DEFAULT_WORKSPACE_STATE.regex.replacePattern,
    },
  };
}

/**
 * Encodes the active workspace state into a compressed URL-safe string.
 */
export function encodeWorkspaceToToken(state: WorkspaceState): { token: string; tooLarge: boolean } {
  const json = JSON.stringify(state);
  const token = compressToEncodedURIComponent(json);
  return {
    token,
    tooLarge: token.length > MAX_URL_PARAM_LENGTH,
  };
}

/**
 * Builds a full shareable URL using hash parameters (#s=...) so large payloads stay client-side.
 */
export function buildShareUrl(state: WorkspaceState): { url: string; tooLarge: boolean } {
  const { token, tooLarge } = encodeWorkspaceToToken(state);
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = `${HASH_PREFIX}${token}`;
  return { url: url.toString(), tooLarge };
}

/**
 * Decodes a compressed token string into a sanitized WorkspaceState.
 */
export function decodeTokenToWorkspace(token: string): WorkspaceState | null {
  if (!token || token.length > MAX_URL_PARAM_LENGTH * 2) {
    return null;
  }
  try {
    const decompressed = decompressFromEncodedURIComponent(token);
    if (!decompressed) return null;
    const parsed: unknown = JSON.parse(decompressed);
    return sanitizeWorkspaceState(parsed);
  } catch {
    return null;
  }
}

/**
 * Extracts workspace state from either URL hash (#s=...) or query string (?s=...).
 */
export function readWorkspaceFromUrl(): {
  hasParam: boolean;
  state: WorkspaceState | null;
  error?: string;
} {
  if (typeof window === 'undefined') {
    return { hasParam: false, state: null };
  }

  let token: string | null = null;
  const rawHash = window.location.hash.replace(/^#/, '');

  if (rawHash.startsWith(HASH_PREFIX)) {
    token = rawHash.slice(HASH_PREFIX.length);
  } else {
    const hashParams = new URLSearchParams(rawHash);
    if (hashParams.has('s')) {
      token = hashParams.get('s');
    }
  }

  if (!token) {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('s')) {
      token = searchParams.get('s');
    }
  }

  if (token === null) {
    return { hasParam: false, state: null };
  }

  if (token.length > MAX_URL_PARAM_LENGTH * 2) {
    return {
      hasParam: true,
      state: null,
      error: 'Shared URL payload exceeded the maximum supported size.',
    };
  }

  const decoded = decodeTokenToWorkspace(token);
  if (!decoded) {
    return {
      hasParam: true,
      state: null,
      error: 'Shared URL parameter was malformed or corrupted. Loaded local workspace instead.',
    };
  }

  return { hasParam: true, state: decoded };
}
