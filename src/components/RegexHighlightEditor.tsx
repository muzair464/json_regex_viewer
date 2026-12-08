import { useMemo, useRef, type ReactNode } from 'react';
import type { RegexMatchItem } from '../types/playground';

interface RegexHighlightEditorProps {
  value: string;
  onChange: (value: string) => void;
  matches: RegexMatchItem[];
  activeMatchIndex: number | null;
  placeholder?: string;
}

const MATCH_BG_PALETTE = [
  'bg-sky-400/30 dark:bg-sky-500/30',
  'bg-amber-400/30 dark:bg-amber-500/30',
];

const GROUP_BG_PALETTE = [
  'bg-violet-400/35 dark:bg-violet-500/35',
  'bg-emerald-400/35 dark:bg-emerald-500/35',
  'bg-rose-400/35 dark:bg-rose-500/35',
  'bg-cyan-400/35 dark:bg-cyan-500/35',
];

/**
 * Renders a single match slice, sub-highlighting capture groups without altering character widths.
 */
function renderMatchContent(
  text: string,
  match: RegexMatchItem,
  isActive: boolean,
): ReactNode {
  const baseClass = isActive
    ? 'bg-sky-500/45 ring-1 ring-sky-500 dark:bg-sky-400/40 dark:ring-sky-400'
    : MATCH_BG_PALETTE[match.matchIndex % MATCH_BG_PALETTE.length];

  // Collect valid non-empty capture group spans within this match
  const groupSpans = match.groups
    .filter(
      (g): g is typeof g & { start: number; end: number } =>
        typeof g.start === 'number' &&
        typeof g.end === 'number' &&
        g.end > g.start &&
        g.start >= match.start &&
        g.end <= match.end,
    )
    .sort((a, b) => a.start - b.start || b.end - a.end);

  if (groupSpans.length === 0) {
    return (
      <span className={`rounded-[2px] ${baseClass}`}>
        {text.slice(match.start, match.end)}
      </span>
    );
  }

  // Build non-overlapping segments inside [match.start, match.end] using outermost group for simplicity
  const segments: ReactNode[] = [];
  let cursor = match.start;

  for (const grp of groupSpans) {
    if (grp.start < cursor) continue;
    if (grp.start > cursor) {
      segments.push(
        <span key={`m-${match.matchIndex}-pre-${cursor}`}>{text.slice(cursor, grp.start)}</span>,
      );
    }
    const groupColor = GROUP_BG_PALETTE[(grp.index - 1) % GROUP_BG_PALETTE.length];
    segments.push(
      <span
        key={`m-${match.matchIndex}-g-${grp.index}-${grp.start}`}
        className={`rounded-[2px] ${groupColor}`}
      >
        {text.slice(grp.start, grp.end)}
      </span>,
    );
    cursor = grp.end;
  }

  if (cursor < match.end) {
    segments.push(
      <span key={`m-${match.matchIndex}-post-${cursor}`}>{text.slice(cursor, match.end)}</span>,
    );
  }

  return <span className={`rounded-[2px] ${baseClass}`}>{segments}</span>;
}

export function RegexHighlightEditor({
  value,
  onChange,
  matches,
  activeMatchIndex,
  placeholder,
}: RegexHighlightEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const syncScroll = () => {
    if (!textareaRef.current || !backdropRef.current) return;
    backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
  };

  const highlightedNodes = useMemo(() => {
    if (!value) return null;
    if (matches.length === 0) {
      return <span>{value}</span>;
    }

    const nodes: ReactNode[] = [];
    let cursor = 0;

    for (const match of matches) {
      if (match.start < cursor) {
        continue;
      }

      if (match.start > cursor) {
        nodes.push(<span key={`plain-${cursor}`}>{value.slice(cursor, match.start)}</span>);
      }

      if (match.start === match.end) {
        // Zero-length match marker rendered without taking horizontal space
        nodes.push(
          <span
            key={`zero-${match.matchIndex}-${match.start}`}
            className="relative inline-block w-0 align-baseline"
          >
            <span className="absolute -left-[1px] -top-3.5 h-4 w-[2px] bg-amber-500" />
          </span>,
        );
      } else {
        nodes.push(
          <span key={`match-${match.matchIndex}-${match.start}`}>
            {renderMatchContent(value, match, activeMatchIndex === match.matchIndex)}
          </span>,
        );
      }

      cursor = match.end;
    }

    if (cursor < value.length) {
      nodes.push(<span key={`tail-${cursor}`}>{value.slice(cursor)}</span>);
    }

    // Preserve trailing newline height parity with textarea
    if (value.endsWith('\n')) {
      nodes.push(<span key="trailing-nl">{'\n'}</span>);
    }

    return nodes;
  }, [value, matches, activeMatchIndex]);

  return (
    <div className="relative flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-950">
      {/* Highlighted Backdrop */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="regex-editor-layer pointer-events-none absolute inset-0 overflow-y-scroll p-4 text-transparent"
      >
        <div className="text-slate-800 dark:text-slate-100">{highlightedNodes}</div>
      </div>

      {/* Interactive Transparent Textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        spellCheck={false}
        aria-label="Regex test string"
        placeholder={placeholder}
        className="regex-editor-layer relative z-10 h-full w-full resize-none overflow-y-scroll bg-transparent p-4 text-transparent caret-slate-900 outline-none selection:bg-sky-500/25 placeholder:text-slate-400 dark:caret-slate-100 dark:placeholder:text-slate-600"
      />
    </div>
  );
}
