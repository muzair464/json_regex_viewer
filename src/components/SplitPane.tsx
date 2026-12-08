import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GripVertical } from 'lucide-react';

interface SplitPaneProps {
  leftTitle: string;
  rightTitle: string;
  leftPane: ReactNode;
  rightPane: ReactNode;
}

/**
 * Desktop resizable split-screen container and mobile tabbed/stacked view.
 */
export function SplitPane({ leftTitle, rightTitle, leftPane, rightPane }: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<'left' | 'right' | 'stacked'>('stacked');

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPercent = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(28, Math.min(72, rawPercent));
    setSplitPercent(Math.round(clamped * 10) / 10);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (event: MouseEvent) => {
      updateSplitFromClientX(event.clientX);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, updateSplitFromClientX]);

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {/* Mobile / Tablet Pane View Selector */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-3 py-1.5 lg:hidden dark:border-slate-800 dark:bg-slate-900/70">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Mobile View
        </span>
        <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setMobileTab('stacked')}
            className={`rounded px-2 py-0.5 font-medium transition ${
              mobileTab === 'stacked'
                ? 'bg-sky-500 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Stacked
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('left')}
            className={`rounded px-2 py-0.5 font-medium transition ${
              mobileTab === 'left'
                ? 'bg-sky-500 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {leftTitle}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('right')}
            className={`rounded px-2 py-0.5 font-medium transition ${
              mobileTab === 'right'
                ? 'bg-sky-500 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {rightTitle}
          </button>
        </div>
      </div>

      {/* Desktop Split-Screen Layout */}
      <div ref={containerRef} className="hidden lg:flex flex-1 min-h-0 overflow-hidden">
        <div
          style={{ width: `${splitPercent}%` }}
          className="flex flex-col min-w-0 min-h-0 overflow-hidden"
        >
          {leftPane}
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize split panes"
          title="Drag to resize · Double-click to reset (50/50)"
          onMouseDown={() => setIsDragging(true)}
          onDoubleClick={() => setSplitPercent(50)}
          className={`group relative flex w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-slate-200 bg-slate-100/80 transition hover:bg-sky-500/15 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:bg-sky-500/20 ${
            isDragging ? 'bg-sky-500/25 dark:bg-sky-500/30' : ''
          }`}
        >
          <GripVertical className="h-4 w-4 text-slate-400 transition group-hover:text-sky-500 dark:text-slate-600" />
        </div>

        <div
          style={{ width: `calc(${100 - splitPercent}% - 0.5rem)` }}
          className="flex flex-col min-w-0 min-h-0 overflow-hidden"
        >
          {rightPane}
        </div>
      </div>

      {/* Mobile / Tablet Layout */}
      <div className="flex flex-1 flex-col min-h-0 overflow-y-auto lg:hidden">
        {(mobileTab === 'stacked' || mobileTab === 'left') && (
          <div
            className={`flex flex-col min-w-0 ${
              mobileTab === 'stacked'
                ? 'min-h-[380px] border-b border-slate-200 dark:border-slate-800'
                : 'flex-1 min-h-0'
            }`}
          >
            {leftPane}
          </div>
        )}
        {(mobileTab === 'stacked' || mobileTab === 'right') && (
          <div className={`flex flex-col min-w-0 ${mobileTab === 'stacked' ? 'min-h-[380px]' : 'flex-1 min-h-0'}`}>
            {rightPane}
          </div>
        )}
      </div>
    </div>
  );
}
