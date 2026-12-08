import { useState, type FormEvent } from 'react';
import { BookmarkPlus, Braces, Clock, Regex, Trash2, X } from 'lucide-react';
import type { HistorySnapshot } from '../types/playground';
import { MAX_HISTORY_ITEMS } from '../utils/storage';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: HistorySnapshot[];
  onSaveSnapshot: (name: string) => void;
  onLoadSnapshot: (snapshot: HistorySnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryDrawer({
  open,
  onClose,
  items,
  onSaveSnapshot,
  onLoadSnapshot,
  onDeleteSnapshot,
  onClearHistory,
}: HistoryDrawerProps) {
  const [snapshotName, setSnapshotName] = useState('');

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSaveSnapshot(snapshotName.trim());
    setSnapshotName('');
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Recent snippets and history"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Snippets &amp; History
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Stored locally in your browser (max {MAX_HISTORY_ITEMS} snapshots)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history drawer"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Save Snapshot Form */}
        <form
          onSubmit={handleSubmit}
          className="border-b border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <label
            htmlFor="snapshot-name-input"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Save Current Workspace Snapshot
          </label>
          <div className="flex items-center gap-2">
            <input
              id="snapshot-name-input"
              type="text"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="Optional name (e.g. Auth API payload)"
              className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </form>

        {/* Saved Items List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <Clock className="mb-2 h-6 w-6 opacity-40" />
              No saved snapshots yet. Save your current JSON or Regex workspace above to reload it anytime.
            </div>
          ) : (
            items.map((item) => {
              const previewText =
                item.mode === 'json'
                  ? item.state.json.input.slice(0, 90)
                  : `/${item.state.regex.pattern}/${item.state.regex.flags.join('')}`;

              return (
                <div
                  key={item.id}
                  className="group rounded-lg border border-slate-200 bg-slate-50/60 p-3 transition hover:border-sky-400/60 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-sky-500/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSnapshot(item);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        {item.mode === 'json' ? (
                          <Braces className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                        ) : (
                          <Regex className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        )}
                        <span className="truncate text-xs font-semibold text-slate-900 group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                          {item.name}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {previewText || '(empty)'}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(item.id)}
                      aria-label={`Delete snapshot ${item.name}`}
                      className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Clear All */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClearHistory}
              className="w-full rounded-md border border-rose-200 bg-rose-50/70 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60"
            >
              Clear All Local History
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
