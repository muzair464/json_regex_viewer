import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Code2,
  Copy,
  FileJson,
  FolderTree,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { JSON_SAMPLES } from '../constants/samples';
import { useDebounce } from '../hooks/useDebounce';
import type { JsonIndentOption, JsonWorkspaceState } from '../types/playground';
import { validateAndFormatJson } from '../utils/json';
import { JsonTreeView } from './JsonTreeView';
import { SplitPane } from './SplitPane';

interface JsonPlaygroundProps {
  state: JsonWorkspaceState;
  onChange: (updater: (prev: JsonWorkspaceState) => JsonWorkspaceState) => void;
  onCopy: (text: string, label: string) => void;
}

export function JsonPlayground({ state, onChange, onCopy }: JsonPlaygroundProps) {
  const debouncedInput = useDebounce(state.input, 70);

  const validation = useMemo(
    () => validateAndFormatJson(debouncedInput, state.indent, state.sortKeys),
    [debouncedInput, state.indent, state.sortKeys],
  );

  const handleFormatInputInPlace = () => {
    const result = validateAndFormatJson(state.input, state.indent, state.sortKeys);
    if (result.valid) {
      onChange((prev) => ({ ...prev, input: result.formatted }));
    }
  };

  const leftPane = (
    <section className="flex flex-1 flex-col min-h-0 bg-white dark:bg-slate-950">
      {/* Left Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-2">
          <FileJson className="h-4 w-4 text-sky-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Raw JSON Input
          </span>
          {validation.valid ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Valid
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertCircle className="h-3 w-3" />
              Invalid
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quick Samples */}
          <div className="flex items-center gap-1">
            {JSON_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                title={sample.description}
                onClick={() => onChange((prev) => ({ ...prev, input: sample.payload }))}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleFormatInputInPlace}
            disabled={!validation.valid}
            title="Format input in-place (Ctrl/Cmd + Enter)"
            className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-3 w-3" />
            Format
          </button>

          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, input: '' }))}
            title="Clear input"
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-rose-700 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Editor Textarea */}
      <div className="relative flex-1 min-h-0">
        <textarea
          value={state.input}
          onChange={(e) => onChange((prev) => ({ ...prev, input: e.target.value }))}
          spellCheck={false}
          aria-label="Raw JSON input"
          placeholder='Paste raw or messy JSON here, e.g. {"hello":"world"}'
          className="h-full w-full resize-none bg-transparent p-4 font-mono text-[13px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
        />
      </div>

      {/* Validation Error Banner or Quick Stats */}
      {!validation.valid ? (
        <div className="flex items-start gap-2 border-t border-rose-500/25 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold">
              Syntax Error
              {validation.errorLine !== undefined
                ? ` at line ${validation.errorLine}${validation.errorColumn !== undefined ? `, column ${validation.errorColumn}` : ''}`
                : ''}
              :
            </span>{' '}
            <span className="font-mono break-words">{validation.errorMessage}</span>
          </div>
        </div>
      ) : (
        validation.stats && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-3.5 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            <div className="flex items-center gap-3 font-mono">
              <span>{validation.stats.keys} keys</span>
              <span>depth {validation.stats.depth}</span>
              <span>{validation.stats.bytes.toLocaleString()} bytes</span>
            </div>
            <span className="hidden sm:inline">Press Ctrl/Cmd + Enter to format input</span>
          </div>
        )
      )}
    </section>
  );

  const rightPane = (
    <section className="flex flex-1 flex-col min-h-0 bg-white dark:bg-slate-950">
      {/* Right Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70">
        {/* View Switcher: Tree vs Formatted */}
        <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, outputView: 'tree' }))}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition ${
              state.outputView === 'tree'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5" />
            Tree Explorer
          </button>
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, outputView: 'formatted' }))}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition ${
              state.outputView === 'formatted'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Formatted JSON
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Indentation selector */}
          <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-950">
            {(['2', '4', 'min'] as JsonIndentOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, indent: opt }))}
                className={`rounded px-2 py-0.5 font-mono font-medium transition ${
                  state.indent === opt
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt === 'min' ? 'Min' : `${opt}sp`}
              </button>
            ))}
          </div>

          {/* Sort Keys Toggle */}
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, sortKeys: !prev.sortKeys }))}
            aria-pressed={state.sortKeys}
            title="Sort object keys alphabetically"
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition ${
              state.sortKeys
                ? 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Keys
          </button>

          <button
            type="button"
            disabled={!validation.valid}
            onClick={() => onCopy(validation.formatted, 'Formatted JSON')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-sky-400 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
          >
            <Copy className="h-3 w-3" />
            Copy Output
          </button>
        </div>
      </div>

      {/* Right Content */}
      {!validation.valid ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="rounded-full bg-rose-500/10 p-3 text-rose-500">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            Waiting for valid JSON
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Fix the syntax error on the left pane or click one of the sample payloads to inspect formatted output and tree nodes.
          </p>
        </div>
      ) : state.outputView === 'tree' ? (
        <JsonTreeView data={validation.parsed} onCopy={onCopy} />
      ) : (
        <div className="flex-1 overflow-auto p-4">
          <pre className="font-mono text-[13px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
            {validation.formatted}
          </pre>
        </div>
      )}
    </section>
  );

  return (
    <SplitPane
      leftTitle="Input"
      rightTitle="Explorer"
      leftPane={leftPane}
      rightPane={rightPane}
    />
  );
}
