import {
  Braces,
  History,
  Moon,
  Regex,
  RotateCcw,
  Share2,
  Sun,
} from 'lucide-react';
import type { PlaygroundMode, ThemeMode } from '../types/playground';

interface HeaderProps {
  activeMode: PlaygroundMode;
  onModeChange: (mode: PlaygroundMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCopyShareLink: () => void;
  onOpenHistory: () => void;
  historyCount: number;
  onResetWorkspace: () => void;
}

export function Header({
  activeMode,
  onModeChange,
  theme,
  onToggleTheme,
  onCopyShareLink,
  onOpenHistory,
  historyCount,
  onResetWorkspace,
}: HeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
      {/* Brand + Mode Switcher */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-xs">
            <Braces className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Regex &amp; JSON Playground
            </h1>
            <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400">
              Zero-backend visual formatter, validator &amp; pattern debugger
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <nav
          aria-label="Playground mode"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            onClick={() => onModeChange('json')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
              activeMode === 'json'
                ? 'bg-white text-sky-600 shadow-xs dark:bg-slate-800 dark:text-sky-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Braces className="h-3.5 w-3.5" />
            JSON Formatter
          </button>
          <button
            type="button"
            onClick={() => onModeChange('regex')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
              activeMode === 'regex'
                ? 'bg-white text-sky-600 shadow-xs dark:bg-slate-800 dark:text-sky-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Regex className="h-3.5 w-3.5" />
            Regex Tester
          </button>
        </nav>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onCopyShareLink}
          title="Copy shareable URL (Ctrl/Cmd + Shift + C)"
          className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-500"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Copy Share Link</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          title="Open saved snippets and local history"
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <History className="h-3.5 w-3.5" />
          <span>History</span>
          {historyCount > 0 && (
            <span className="rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {historyCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onResetWorkspace}
          title="Reset workspace to default sample data"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-700 dark:hover:text-rose-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
