import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eraser,
  Play,
  Regex,
  Replace,
  Timer,
} from 'lucide-react';
import { ALL_REGEX_FLAGS, REGEX_PRESETS } from '../constants/samples';
import { useDebounce } from '../hooks/useDebounce';
import type { RegexExecutionResult, RegexFlag, RegexWorkspaceState } from '../types/playground';
import { SafeRegexRunner } from '../utils/regexRunner';
import { RegexHighlightEditor } from './RegexHighlightEditor';
import { SplitPane } from './SplitPane';

interface RegexPlaygroundProps {
  state: RegexWorkspaceState;
  forceRunVersion: number;
  onChange: (updater: (prev: RegexWorkspaceState) => RegexWorkspaceState) => void;
  onCopy: (text: string, label: string) => void;
}

export function RegexPlayground({
  state,
  forceRunVersion,
  onChange,
  onCopy,
}: RegexPlaygroundProps) {
  const runnerRef = useRef<SafeRegexRunner | null>(null);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [result, setResult] = useState<RegexExecutionResult>({
    valid: true,
    timedOut: false,
    matches: [],
    durationMs: 0,
  });

  const debouncedPattern = useDebounce(state.pattern, 65);
  const debouncedTestText = useDebounce(state.testText, 65);
  const debouncedReplacePattern = useDebounce(state.replacePattern, 65);
  const flagsKey = useMemo(() => state.flags.join(''), [state.flags]);

  useEffect(() => {
    const runner = new SafeRegexRunner();
    runnerRef.current = runner;
    return () => {
      runner.dispose();
      runnerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const runner = runnerRef.current;
    if (!runner) return;

    setIsEvaluating(true);
    runner
      .evaluate({
        pattern: debouncedPattern,
        flags: state.flags,
        testText: debouncedTestText,
        replaceEnabled: state.replaceEnabled,
        replacePattern: debouncedReplacePattern,
      })
      .then((res) => {
        if (!cancelled) {
          setResult(res);
          setIsEvaluating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    debouncedPattern,
    debouncedTestText,
    debouncedReplacePattern,
    state.replaceEnabled,
    flagsKey,
    state.flags,
    forceRunVersion,
  ]);

  const toggleFlag = (flag: RegexFlag) => {
    onChange((prev) => {
      const exists = prev.flags.includes(flag);
      const nextFlags = exists ? prev.flags.filter((f) => f !== flag) : [...prev.flags, flag];
      return { ...prev, flags: nextFlags };
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = REGEX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange((prev) => ({
      ...prev,
      pattern: preset.pattern,
      flags: preset.flags,
      testText: preset.sampleText,
      replacePattern: preset.replacePattern ?? prev.replacePattern,
    }));
  };

  const leftPane = (
    <section className="flex flex-1 flex-col min-h-0 bg-white dark:bg-slate-950">
      {/* Pattern & Flags Bar */}
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Regex className="h-4 w-4 text-sky-500" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Regular Expression
            </span>
          </div>

          {/* Preset Chips */}
          <div className="flex flex-wrap items-center gap-1">
            {REGEX_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pattern Input + Flags */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div
            className={`flex flex-1 items-center rounded-md border bg-white px-2.5 py-1.5 font-mono text-sm transition dark:bg-slate-950 ${
              !result.valid || result.timedOut
                ? 'border-rose-400 ring-1 ring-rose-400/30 dark:border-rose-500'
                : 'border-slate-300 focus-within:border-sky-500 focus-within:ring-1 focus-within:ring-sky-500/30 dark:border-slate-700'
            }`}
          >
            <span className="select-none text-slate-400 dark:text-slate-500">/</span>
            <input
              type="text"
              value={state.pattern}
              onChange={(e) => onChange((prev) => ({ ...prev, pattern: e.target.value }))}
              spellCheck={false}
              aria-label="Regular expression pattern"
              placeholder="Enter regex pattern..."
              className="mx-1.5 w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
            />
            <span className="select-none text-slate-400 dark:text-slate-500">
              /{state.flags.join('')}
            </span>
          </div>

          {/* Flag Toggles */}
          <div className="flex items-center gap-1">
            {ALL_REGEX_FLAGS.map(({ flag, label, description }) => {
              const active = state.flags.includes(flag);
              return (
                <button
                  key={flag}
                  type="button"
                  onClick={() => toggleFlag(flag)}
                  aria-pressed={active}
                  title={`${flag} (${label}): ${description}`}
                  className={`h-8 w-8 rounded-md border font-mono text-xs font-semibold transition ${
                    active
                      ? 'border-sky-500 bg-sky-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {flag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Pattern Error or Timeout Warning */}
        {!result.valid && result.error && (
          <div className="mt-2 flex items-start gap-1.5 rounded-md border border-rose-500/25 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="font-mono break-words">{result.error}</span>
          </div>
        )}
        {result.timedOut && result.error && (
          <div className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-500/30 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>{result.error}</span>
          </div>
        )}
      </div>

      {/* Test String Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/40">
        <div className="flex items-center gap-2">
          <span className="font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Test String
          </span>
          <span className="text-[11px] text-slate-400">
            Matches &amp; capture groups highlight live
          </span>
        </div>
        <button
          type="button"
          onClick={() => onChange((prev) => ({ ...prev, testText: '' }))}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-200/70 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
        >
          <Eraser className="h-3 w-3" />
          Clear
        </button>
      </div>

      {/* Live Highlighted Editor */}
      <RegexHighlightEditor
        value={state.testText}
        onChange={(nextText) => onChange((prev) => ({ ...prev, testText: nextText }))}
        matches={result.valid && !result.timedOut ? result.matches : []}
        activeMatchIndex={activeMatchIndex}
        placeholder="Paste or type test text here to match against your regular expression..."
      />

      {/* Footer Status */}
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-3.5 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        <div className="flex items-center gap-3 font-mono">
          <span>{state.testText.length} chars</span>
          <span>{state.testText.split('\n').length} lines</span>
        </div>
        <div className="flex items-center gap-2 font-mono">
          <Timer className="h-3 w-3" />
          <span>{isEvaluating ? 'evaluating...' : `${result.durationMs} ms`}</span>
        </div>
      </div>
    </section>
  );

  const rightPane = (
    <section className="flex flex-1 flex-col min-h-0 bg-white dark:bg-slate-950">
      {/* Match Inspector Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Match Inspector
          </span>
          {result.valid && !result.timedOut ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                result.matches.length > 0
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {result.matches.length > 0 && <CheckCircle2 className="h-3 w-3" />}
              {result.matches.length} {result.matches.length === 1 ? 'match' : 'matches'}
              {result.truncated ? ' (capped at 500)' : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
              <Play className="h-3 w-3" />
              Paused
            </span>
          )}
        </div>

        {/* Toggle Replace Mode */}
        <button
          type="button"
          onClick={() => onChange((prev) => ({ ...prev, replaceEnabled: !prev.replaceEnabled }))}
          aria-pressed={state.replaceEnabled}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition ${
            state.replaceEnabled
              ? 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Replace className="h-3.5 w-3.5" />
          Replace Mode
        </button>
      </div>

      {/* Optional Replace Mode Section */}
      {state.replaceEnabled && (
        <div className="border-b border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="replace-pattern-input"
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              Substitution Pattern <span className="font-normal text-slate-400">($1, $&lt;name&gt;, $&amp;)</span>
            </label>
            <button
              type="button"
              onClick={() => onCopy(result.replacedText ?? state.testText, 'Replaced Output')}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Copy className="h-3 w-3" />
              Copy Result
            </button>
          </div>
          <input
            id="replace-pattern-input"
            type="text"
            value={state.replacePattern}
            onChange={(e) => onChange((prev) => ({ ...prev, replacePattern: e.target.value }))}
            spellCheck={false}
            placeholder="e.g., $1-$2 or $<user> [at] $<domain>"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-2 max-h-36 overflow-auto rounded-md border border-slate-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap break-words dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {result.replacedText ?? state.testText}
          </div>
        </div>
      )}

      {/* Matches & Capture Groups List */}
      <div className="flex-1 overflow-auto p-3 space-y-2.5">
        {!state.pattern ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Enter a regex pattern or select a preset chip above to inspect matches and capture groups.
          </div>
        ) : result.matches.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {result.valid && !result.timedOut
              ? 'No matches found in the current test string.'
              : 'Fix the regex pattern or simplify backtracking to view matches.'}
          </div>
        ) : (
          result.matches.map((match) => (
            <div
              key={`${match.matchIndex}-${match.start}`}
              onMouseEnter={() => setActiveMatchIndex(match.matchIndex)}
              onMouseLeave={() => setActiveMatchIndex(null)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 transition hover:border-sky-400/60 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-sky-500/50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    Match #{match.matchIndex + 1}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {match.start}..{match.end}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onCopy(match.value, `Match #${match.matchIndex + 1}`)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
              </div>

              <div className="mt-1.5 rounded border border-slate-200/80 bg-white px-2 py-1 font-mono text-xs text-slate-900 break-all dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                {match.value === '' ? (
                  <span className="italic text-slate-400">(empty zero-length match)</span>
                ) : (
                  match.value
                )}
              </div>

              {match.groups.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                  {match.groups.map((group) => (
                    <div
                      key={`${match.matchIndex}-g-${group.index}`}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                        <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-semibold text-violet-700 dark:text-violet-300">
                          ${group.index}
                        </span>
                        {group.name && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                            {group.name}
                          </span>
                        )}
                        {group.start !== undefined && group.end !== undefined && (
                          <span className="text-[10px] text-slate-400">
                            {group.start}..{group.end}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 text-right font-mono text-xs text-slate-700 break-all dark:text-slate-300">
                        {group.value === undefined ? (
                          <span className="italic text-slate-400">undefined</span>
                        ) : (
                          group.value
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );

  return (
    <SplitPane
      leftTitle="Pattern & Text"
      rightTitle="Inspector"
      leftPane={leftPane}
      rightPane={rightPane}
    />
  );
}
