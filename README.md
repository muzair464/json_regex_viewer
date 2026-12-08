# Regex & JSON Visual Playground

A fast, zero-backend, split-screen developer utility for formatting and validating JSON, testing regular expressions in real time with visual match & capture-group highlights, and sharing workspace state via compressed URLs.

## Features

### JSON Formatter, Validator & Explorer
- **Real-time Validation & Formatting:** Format JSON with `2 spaces`, `4 spaces`, or `Minified` output, plus optional recursive **Sort Keys**.
- **Pinpoint Error Feedback:** Clear Valid / Invalid status badges with syntax error line and column numbers when JSON is malformed.
- **Interactive Tree Explorer:** Collapsible key-value tree inspector with type badges, Expand All / Collapse All controls, and one-click copy for **JSONPath** (`$.data[0].email`) or values.
- **Quick Samples:** One-click sample payloads (`API Response`, `Nested Config`, `Log Records`).

### Real-Time Regex Tester & Match Highlighter
- **Pattern & Flags:** Live regex input with toggleable `g`, `i`, `m`, `s`, `u` flags and inline syntax error reporting.
- **Catastrophic Backtracking Protection:** Regex evaluation runs inside a dedicated **Web Worker** with a `300ms` execution timeout guard—if a pattern stalls (ReDoS), the worker is terminated immediately without freezing the UI.
- **Live Match & Capture Group Highlighting:** Synchronized overlay highlighting directly over the test string with alternating match colors, capture group tints, and hover focus from the inspector.
- **Match Inspector & Replace Mode:** Displays match counts, `start..end` ranges, numbered (`$1`) and named (`$<name>`) capture groups, plus live **Replace Mode** substitution previews.
- **Common Presets:** Quick-insert chips for `Email`, `URL`, `IPv4`, `ISO Date`, `Hex Color`, and `JSON Key-Value`.

### Shareable URLs, Local Storage & Shortcuts
- **Zero-Backend URL Sharing:** Workspace state is compressed with `lz-string` into the URL hash (`#s=...`) with graceful handling for malformed or oversized URLs.
- **Auto-Save & Snapshot History:** Automatically saves working state to `localStorage` and maintains up to `20` named snapshots in a slide-over History drawer.
- **Developer UX:** Dark/light theme toggle (persisted in `localStorage`), resizable desktop split-screen (`lg+`), tabbed/stacked mobile layout, and keyboard shortcuts:
  - `Ctrl/Cmd + Enter` — Format JSON in-place or re-run Regex
  - `Ctrl/Cmd + Shift + C` — Copy shareable URL

---

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + JetBrains Mono / Inter
- **Icons:** Lucide React
- **URL Compression:** `lz-string`
- **Testing:** Vitest

---

## Folder Structure

```text
regex-json-playground/
├── index.html
├── package.json
├── vercel.json
├── vite.config.ts
├── tsconfig.json
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── types/
    │   └── playground.ts
    ├── constants/
    │   └── samples.ts
    ├── hooks/
    │   ├── useDebounce.ts
    │   ├── useTheme.ts
    │   └── useKeyboardShortcuts.ts
    ├── workers/
    │   └── regexWorker.ts
    ├── utils/
    │   ├── json.ts
    │   ├── regex.ts
    │   ├── regexRunner.ts
    │   ├── storage.ts
    │   ├── urlState.ts
    │   └── __tests__/
    │       └── playground.test.ts
    └── components/
        ├── Header.tsx
        ├── SplitPane.tsx
        ├── JsonPlayground.tsx
        ├── JsonTreeView.tsx
        ├── RegexPlayground.tsx
        ├── RegexHighlightEditor.tsx
        ├── HistoryDrawer.tsx
        └── Toast.tsx
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Run typecheck + production build
npm run build

# 4. Run ESLint
npm run lint

# 5. Run unit tests
npm test
```

---

## Pushing to GitHub & Deploying on Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "feat: initial Regex & JSON Visual Playground"
git branch -M main
git remote add origin https://github.com/<your-username>/regex-json-playground.git
git push -u origin main
```

### 2. Deploy on Vercel

**Option A — Vercel Dashboard (Recommended)**
1. Go to [vercel.com/new](https://vercel.com/new) and import your `regex-json-playground` GitHub repository.
2. Vercel auto-detects **Vite** using `vercel.json`:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Click **Deploy**. No environment variables or database setup are required.

**Option B — Vercel CLI**
```bash
npm install -g vercel
vercel --prod
```
