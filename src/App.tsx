import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HistoryDrawer } from './components/HistoryDrawer';
import { JsonPlayground } from './components/JsonPlayground';
import { RegexPlayground } from './components/RegexPlayground';
import { ToastContainer } from './components/Toast';
import { DEFAULT_WORKSPACE_STATE } from './constants/samples';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTheme } from './hooks/useTheme';
import type {
  HistorySnapshot,
  PlaygroundMode,
  ToastMessage,
  WorkspaceState,
} from './types/playground';
import { validateAndFormatJson } from './utils/json';
import {
  clearSavedWorkspace,
  loadHistory,
  loadSavedWorkspace,
  MAX_HISTORY_ITEMS,
  saveHistory,
  saveWorkspace,
} from './utils/storage';
import { buildShareUrl, readWorkspaceFromUrl } from './utils/urlState';

function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  return Promise.resolve();
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<HistorySnapshot[]>(() => loadHistory());
  const [forceRunVersion, setForceRunVersion] = useState(0);

  const initialUrlReadRef = useRef(readWorkspaceFromUrl());
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    const urlResult = initialUrlReadRef.current;
    if (urlResult.state) {
      return urlResult.state;
    }
    return loadSavedWorkspace() ?? DEFAULT_WORKSPACE_STATE;
  });

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Notify user if initial URL hydration had an error or succeeded
  useEffect(() => {
    const urlResult = initialUrlReadRef.current;
    if (urlResult.error) {
      addToast('warning', urlResult.error);
    } else if (urlResult.hasParam && urlResult.state) {
      addToast('info', 'Loaded shared workspace from URL.');
    }
  }, [addToast]);

  // Auto-save workspace state to localStorage on every update
  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  const handleCopy = useCallback(
    (text: string, label: string) => {
      copyTextToClipboard(text)
        .then(() => addToast('success', `Copied ${label} to clipboard.`))
        .catch(() => addToast('error', `Failed to copy ${label}.`));
    },
    [addToast],
  );

  const handleCopyShareLink = useCallback(() => {
    const { url, tooLarge } = buildShareUrl(workspace);
    window.history.replaceState(null, '', url);
    copyTextToClipboard(url)
      .then(() => {
        if (tooLarge) {
          addToast(
            'warning',
            'Share link copied, though the payload is very large and may exceed browser URL limits.',
          );
        } else {
          addToast('success', 'Shareable link copied to clipboard!');
        }
      })
      .catch(() => addToast('error', 'Failed to copy share link to clipboard.'));
  }, [workspace, addToast]);

  const handleRunOrFormat = useCallback(() => {
    if (workspace.activeMode === 'json') {
      const result = validateAndFormatJson(
        workspace.json.input,
        workspace.json.indent,
        workspace.json.sortKeys,
      );
      if (result.valid) {
        setWorkspace((prev) => ({
          ...prev,
          json: { ...prev.json, input: result.formatted },
        }));
        addToast('success', 'Formatted JSON input.');
      } else {
        addToast('error', result.errorMessage ?? 'Invalid JSON syntax.');
      }
    } else {
      setForceRunVersion((v) => v + 1);
      addToast('info', 'Re-evaluated regular expression.');
    }
  }, [workspace.activeMode, workspace.json, addToast]);

  useKeyboardShortcuts({
    onRunOrFormat: handleRunOrFormat,
    onCopyShareLink: handleCopyShareLink,
  });

  const handleModeChange = (mode: PlaygroundMode) => {
    setWorkspace((prev) => ({ ...prev, activeMode: mode }));
  };

  const handleResetWorkspace = () => {
    clearSavedWorkspace();
    setWorkspace(DEFAULT_WORKSPACE_STATE);
    if (window.location.hash || window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    addToast('info', 'Workspace reset to default samples.');
  };

  const handleSaveSnapshot = (customName: string) => {
    const defaultLabel =
      workspace.activeMode === 'json'
        ? `JSON Snippet (${new Date().toLocaleTimeString()})`
        : `Regex /${workspace.regex.pattern.slice(0, 22) || 'empty'}/`;

    const snapshot: HistorySnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: customName || defaultLabel,
      createdAt: Date.now(),
      mode: workspace.activeMode,
      state: structuredClone(workspace),
    };

    const next = [snapshot, ...history].slice(0, MAX_HISTORY_ITEMS);
    setHistory(next);
    saveHistory(next);
    addToast('success', `Saved snapshot "${snapshot.name}".`);
  };

  const handleLoadSnapshot = (snapshot: HistorySnapshot) => {
    setWorkspace(structuredClone(snapshot.state));
    addToast('info', `Loaded snapshot "${snapshot.name}".`);
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    saveHistory(next);
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
    addToast('info', 'Cleared local snapshot history.');
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <Header
        activeMode={workspace.activeMode}
        onModeChange={handleModeChange}
        theme={theme}
        onToggleTheme={toggleTheme}
        onCopyShareLink={handleCopyShareLink}
        onOpenHistory={() => setHistoryOpen(true)}
        historyCount={history.length}
        onResetWorkspace={handleResetWorkspace}
      />

      <main className="flex flex-1 flex-col min-h-0 overflow-hidden">
        {workspace.activeMode === 'json' ? (
          <JsonPlayground
            state={workspace.json}
            onChange={(updater) =>
              setWorkspace((prev) => ({ ...prev, json: updater(prev.json) }))
            }
            onCopy={handleCopy}
          />
        ) : (
          <RegexPlayground
            state={workspace.regex}
            forceRunVersion={forceRunVersion}
            onChange={(updater) =>
              setWorkspace((prev) => ({ ...prev, regex: updater(prev.regex) }))
            }
            onCopy={handleCopy}
          />
        )}
      </main>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={history}
        onSaveSnapshot={handleSaveSnapshot}
        onLoadSnapshot={handleLoadSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
        onClearHistory={handleClearHistory}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
