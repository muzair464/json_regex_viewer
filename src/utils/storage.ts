import { sanitizeWorkspaceState } from './urlState';
import type { HistorySnapshot, ThemeMode, WorkspaceState } from '../types/playground';

const WORKSPACE_STORAGE_KEY = 'rjplay:workspace:v1';
const HISTORY_STORAGE_KEY = 'rjplay:history:v1';
const THEME_STORAGE_KEY = 'rjplay:theme:v1';
export const MAX_HISTORY_ITEMS = 20;

export function loadSavedWorkspace(): WorkspaceState | null {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeWorkspaceState(parsed);
  } catch {
    return null;
  }
}

export function saveWorkspace(state: WorkspaceState): void {
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function clearSavedWorkspace(): void {
  try {
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadHistory(): HistorySnapshot[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validItems: HistorySnapshot[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const sanitizedState = sanitizeWorkspaceState(obj.state);
      if (
        typeof obj.id === 'string' &&
        typeof obj.name === 'string' &&
        typeof obj.createdAt === 'number' &&
        sanitizedState
      ) {
        validItems.push({
          id: obj.id,
          name: obj.name,
          createdAt: obj.createdAt,
          mode: sanitizedState.activeMode,
          state: sanitizedState,
        });
      }
    }
    return validItems.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(items: HistorySnapshot[]): void {
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)),
    );
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
  } catch {
    // Ignore
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}
