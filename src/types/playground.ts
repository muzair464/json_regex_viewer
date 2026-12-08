export type PlaygroundMode = 'json' | 'regex';

export type ThemeMode = 'dark' | 'light';

export type JsonIndentOption = '2' | '4' | 'min';

export type JsonOutputView = 'formatted' | 'tree';

export type RegexFlag = 'g' | 'i' | 'm' | 's' | 'u';

export interface JsonWorkspaceState {
  input: string;
  indent: JsonIndentOption;
  sortKeys: boolean;
  outputView: JsonOutputView;
}

export interface RegexWorkspaceState {
  pattern: string;
  flags: RegexFlag[];
  testText: string;
  replaceEnabled: boolean;
  replacePattern: string;
}

export interface WorkspaceState {
  version: 1;
  activeMode: PlaygroundMode;
  json: JsonWorkspaceState;
  regex: RegexWorkspaceState;
}

export interface HistorySnapshot {
  id: string;
  name: string;
  createdAt: number;
  mode: PlaygroundMode;
  state: WorkspaceState;
}

export interface JsonValidationResult {
  valid: boolean;
  formatted: string;
  parsed?: unknown;
  errorMessage?: string;
  errorLine?: number;
  errorColumn?: number;
  stats?: {
    keys: number;
    depth: number;
    bytes: number;
  };
}

export interface RegexCaptureGroup {
  index: number;
  name?: string;
  value: string | undefined;
  start?: number;
  end?: number;
}

export interface RegexMatchItem {
  matchIndex: number;
  start: number;
  end: number;
  value: string;
  groups: RegexCaptureGroup[];
}

export interface RegexExecutionResult {
  valid: boolean;
  timedOut: boolean;
  error?: string;
  matches: RegexMatchItem[];
  replacedText?: string;
  durationMs: number;
  truncated?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
