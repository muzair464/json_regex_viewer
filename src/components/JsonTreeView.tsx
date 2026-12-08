import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { formatJsonPath } from '../utils/json';

interface JsonTreeViewProps {
  data: unknown;
  onCopy: (text: string, label: string) => void;
}

interface TreeNodeProps {
  nodeKey?: string | number;
  value: unknown;
  pathSegments: Array<string | number>;
  depth: number;
  expandSignal: { version: number; expandAll: boolean };
  onCopy: (text: string, label: string) => void;
}

function getTypeBadge(value: unknown): { label: string; colorClass: string } {
  if (value === null) {
    return { label: 'null', colorClass: 'text-slate-400 dark:text-slate-500' };
  }
  if (Array.isArray(value)) {
    return { label: `array[${value.length}]`, colorClass: 'text-amber-600 dark:text-amber-400' };
  }
  switch (typeof value) {
    case 'string':
      return { label: 'str', colorClass: 'text-emerald-600 dark:text-emerald-400' };
    case 'number':
      return { label: 'num', colorClass: 'text-sky-600 dark:text-sky-400' };
    case 'boolean':
      return { label: 'bool', colorClass: 'text-violet-600 dark:text-violet-400' };
    case 'object': {
      const count = Object.keys(value as Record<string, unknown>).length;
      return { label: `obj{${count}}`, colorClass: 'text-indigo-600 dark:text-indigo-400' };
    }
    default:
      return { label: typeof value, colorClass: 'text-slate-500' };
  }
}

function formatPrimitiveValue(value: unknown): { text: string; className: string } {
  if (value === null) {
    return { text: 'null', className: 'italic text-slate-400 dark:text-slate-500' };
  }
  if (typeof value === 'string') {
    return { text: `"${value}"`, className: 'text-emerald-700 dark:text-emerald-300' };
  }
  if (typeof value === 'number') {
    return { text: String(value), className: 'text-sky-700 dark:text-sky-300' };
  }
  if (typeof value === 'boolean') {
    return { text: String(value), className: 'font-semibold text-violet-700 dark:text-violet-300' };
  }
  return { text: String(value), className: 'text-slate-600 dark:text-slate-300' };
}

function TreeNode({
  nodeKey,
  value,
  pathSegments,
  depth,
  expandSignal,
  onCopy,
}: TreeNodeProps) {
  const isExpandable =
    value !== null && typeof value === 'object' && (Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0);

  const [expanded, setExpanded] = useState<boolean>(() => depth < 2);
  const [lastSignalVersion, setLastSignalVersion] = useState(expandSignal.version);

  if (expandSignal.version !== lastSignalVersion) {
    setLastSignalVersion(expandSignal.version);
    setExpanded(expandSignal.expandAll);
  }

  const jsonPath = formatJsonPath(pathSegments);
  const badge = getTypeBadge(value);

  const copyValue = () => {
    const raw = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    onCopy(raw, `Value (${jsonPath})`);
  };

  const copyPath = () => {
    onCopy(jsonPath, `JSONPath`);
  };

  const childEntries: Array<[string | number, unknown]> = Array.isArray(value)
    ? value.map((item, idx) => [idx, item])
    : value !== null && typeof value === 'object'
      ? Object.entries(value as Record<string, unknown>)
      : [];

  return (
    <div className="select-text font-mono text-[13px] leading-6">
      <div
        className="group flex items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800/70"
        style={{ paddingLeft: `${depth * 16 + 6}px` }}
      >
        {isExpandable ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Collapse node' : 'Expand node'}
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="inline-block w-4 shrink-0" />
        )}

        {nodeKey !== undefined && (
          <>
            <span
              className={
                typeof nodeKey === 'number'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'font-medium text-slate-800 dark:text-slate-200'
              }
            >
              {typeof nodeKey === 'number' ? `[${nodeKey}]` : `"${nodeKey}"`}
            </span>
            <span className="text-slate-400">:</span>
          </>
        )}

        {value !== null && typeof value === 'object' ? (
          <button
            type="button"
            onClick={() => isExpandable && setExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded px-1 text-left ${
              isExpandable ? 'cursor-pointer hover:underline' : 'cursor-default'
            }`}
          >
            <span className={`text-xs font-medium ${badge.colorClass}`}>{badge.label}</span>
            {!isExpandable && (
              <span className="text-xs text-slate-400">{Array.isArray(value) ? '[]' : '{}'}</span>
            )}
          </button>
        ) : (
          (() => {
            const prim = formatPrimitiveValue(value);
            return (
              <button
                type="button"
                onClick={copyValue}
                title={`Click to copy value · Path: ${jsonPath}`}
                className={`truncate text-left hover:underline ${prim.className}`}
              >
                {prim.text}
              </button>
            );
          })()
        )}

        {/* Quick hover actions for copying JSONPath or value */}
        <div className="ml-auto flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={copyPath}
            title={`Copy path: ${jsonPath}`}
            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-sans font-medium text-slate-600 hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-400"
          >
            Path
          </button>
          <button
            type="button"
            onClick={copyValue}
            title="Copy value"
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-sans font-medium text-slate-600 hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-400"
          >
            <Copy className="h-2.5 w-2.5" />
            Val
          </button>
        </div>
      </div>

      {isExpandable && expanded && (
        <div>
          {childEntries.map(([childKey, childVal]) => (
            <TreeNode
              key={String(childKey)}
              nodeKey={childKey}
              value={childVal}
              pathSegments={[...pathSegments, childKey]}
              depth={depth + 1}
              expandSignal={expandSignal}
              onCopy={onCopy}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonTreeView({ data, onCopy }: JsonTreeViewProps) {
  const [expandSignal, setExpandSignal] = useState({ version: 0, expandAll: true });

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/40">
        <span className="text-slate-500 dark:text-slate-400">
          Hover any node to copy <code className="font-mono text-sky-600 dark:text-sky-400">JSONPath</code> or value
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpandSignal((s) => ({ version: s.version + 1, expandAll: true }))}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ChevronsUpDown className="h-3 w-3" />
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setExpandSignal((s) => ({ version: s.version + 1, expandAll: false }))}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ChevronsDownUp className="h-3 w-3" />
            Collapse All
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2">
        <TreeNode
          value={data}
          pathSegments={[]}
          depth={0}
          expandSignal={expandSignal}
          onCopy={onCopy}
        />
      </div>
    </div>
  );
}
