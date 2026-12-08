import { useEffect } from 'react';

interface ShortcutHandlers {
  onRunOrFormat: () => void;
  onCopyShareLink: () => void;
}

/**
 * Registers global developer keyboard shortcuts:
 * - Ctrl/Cmd + Enter: Format JSON or force-run Regex
 * - Ctrl/Cmd + Shift + C: Copy Shareable URL
 */
export function useKeyboardShortcuts({ onRunOrFormat, onCopyShareLink }: ShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;

      if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        onRunOrFormat();
        return;
      }

      if (event.shiftKey && event.key.toLowerCase() === 'c' && !event.altKey) {
        event.preventDefault();
        onCopyShareLink();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onRunOrFormat, onCopyShareLink]);
}
