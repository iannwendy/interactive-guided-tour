# Tour Schema, Authoring Guide & Verification

This document specifies the declarative JSON manifest schema, coordinate normalization workflow, rich-text formatting rules, CLI tooling (`scripts/tour-cli.mjs`), and Playwright E2E test suite (`tests/verify-tour.mjs`).

---

## 1. TypeScript Schema Specification

Defined in `src/types/tour.ts`:

```ts
export interface Rect {
  x: number; // Left edge offset in % [0..100]
  y: number; // Top edge offset in % [0..100]
  w: number; // Width in % (0..100]
  h: number; // Height in % (0..100]
}

export type StepType = 'explain' | 'chapter' | 'click' | 'fill';

export interface TourStep {
  type: StepType;
  image: string;  // Screen identifier or path (e.g. "/screens/01")
  text: string;   // Supports **bold**, *italic*, [label](url), and \n
  rect?: Rect;    // Required for explain, click, fill; omitted for chapter
  zoom?: boolean; // Optional viewport magnification toward rect
  value?: string; // Required non-empty string for fill steps
}

export interface TourIntro {
  text: string;
  button: string;
  image: string;
}

export interface TourOutro {
  text: string;
  image: string;
}

export interface TourDefinition {
  id: string;
  title: string;
  width: number;  // Reference canvas width (e.g. 1280)
  height: number; // Reference canvas height (e.g. 800)
  bytes?: {
    light: number;
    dark: number;
  };
  intro: TourIntro;
  steps: TourStep[];
  outro: TourOutro;
}
```

### Field Rules & Constraints
- **`rect` coordinates**: Always expressed as percentages (`0` to `100`) relative to the `width × height` (`1280 × 800`) canvas, satisfying `0 <= x`, `0 <= y`, `w > 0`, `h > 0`, `x + w <= 100`, and `y + h <= 100`.
- **`chapter` steps**: Must omit `rect` (or leave it undefined); always render a centered accent card.
- **`fill` steps**: Must include a non-empty `value` string (used by both the typing simulator and the accessible transcript).
- **Screen identifiers (`image`)**: `extractScreenId(imagePath)` extracts the trailing path segment and strips any `_DARK` suffix (e.g., `"/screens/07"` → `"07"`).

---

## 2. Computing Percentage Coordinates

When capturing screens at a fixed `1280×800` (`16:10`) resolution, convert any element's bounding box in pixels `(left, top, width, height)` to normalized percentages:

```text
x = (left   / 1280) * 100
y = (top    / 800)  * 100
w = (width  / 1280) * 100
h = (height / 800)  * 100
```

Because every coordinate is resolution-independent, the same manifest works seamlessly across small documentation embeds, desktop monitors, retina displays, and fullscreen mode.

---

## 3. Inline Rich-Text Formatter

`formatRichText(text)` in `src/components/InteractiveDemo.tsx` parses a minimal, XSS-safe subset of Markdown into React nodes without `dangerouslySetInnerHTML`:

| Syntax | Rendered React Output |
| --- | --- |
| `**bold text**` | `<strong>bold text</strong>` |
| `*italic text*` | `<em>italic text</em>` |
| `[label](https://...)` | `<a href="..." target="_blank" rel="noreferrer">label</a>` |
| `\n` | `<br />` |

Both callout bubbles and `<details class="transcript">` reuse `formatRichText`, guaranteeing visual and textual parity.

---

## 4. Authoring a New Tour with `scripts/tour-cli.mjs`

The repository includes a zero-dependency Node.js ESM CLI for validating manifests and scaffolding new tours.

### 4.1 Validate a Tour Manifest

```bash
# Validate the default Content-type Builder manifest (39 steps across 26 screens)
npm run tour:verify

# Validate any custom manifest file
node scripts/tour-cli.mjs --verify --file path/to/my-tour.json
```

Validation checks:
1. Top-level JSON structure (`id`, `title`, positive `width`/`height`, valid `intro` & `outro`, non-empty `steps` array).
2. Valid `type` discriminator (`explain | chapter | click | fill`) on every step.
3. Strict percentage bounding-box checks (`[0..100]`, positive dimensions, non-overflowing `x + w <= 100` & `y + h <= 100`) on every non-chapter step.
4. Non-empty `value` on every `fill` step.
5. Prints a complete plain-text transcript summary along with unique screen counts and step-type distribution.

### 4.2 Scaffold a New Tour Template

```bash
node scripts/tour-cli.mjs --scaffold ./my-product-tour
```

Generates a self-contained starter folder containing:
- `tour-schema.json` — Minimal working example covering `explain`, `chapter`, `click`, and `fill` steps.
- `InteractiveDemo.blueprint.tsx` — Standalone React + TypeScript component wired to `<img>` screens.
- `InteractiveDemo.module.css` — Complete stylesheet with container queries, spotlight scrim, and hotspot animations.
- `README.md` — Integration steps for dropping the template into any Vite/React/Docusaurus project.

---

## 5. Included 39-Step Demo Dataset Overview

`src/data/contentTypeBuilderTour.json` demonstrates all four step primitives across a realistic Content-type Builder onboarding flow:

| Segment | Steps | Step Types Used | Highlights Demonstrated |
| --- | :---: | --- | --- |
| **Intro** | `-1` | Intro Card | Blurred backdrop + centered welcome modal (`Let's start 🚀`) |
| **UI Orientation** | `1 – 8` | `explain` (`×8`) | Continuous spotlight transitions + `2.5×` viewport zoom on Step 2 + `8px` edge clamping |
| **Chapter Break** | `9` | `chapter` | Centered accent transition card |
| **Create Collection Type** | `10 – 16` | `click`, `fill`, `explain` | Hotspot click, simulated typing (`"Simple article"`), modal tabs, status badge `"N"`, Save |
| **Add Fields (Text, Rich Text, Media)** | `17 – 31` | `click`, `fill`, `explain` | Multi-step field wizard typing (`"title"`, `"body"`, `"cover"`), Single Media selection, `"New"` badges |
| **Edit & Undo Workflow** | `32 – 38` | `click`, `explain` | Switching Single → Multiple media, `"Modified"` / `"M"` statuses, overflow menu → `Undo last change` |
| **Summary & Outro** | `39` & `Outro` | `chapter` + Outro Card | Completion summary card and `Restart` reset to Intro |

---

## 6. Automated End-to-End Verification (`tests/verify-tour.mjs`)

Run the Playwright Chromium suite via:

```bash
npm run verify
```

The harness automatically boots `vite preview` on an ephemeral free localhost port (or connects to `--url <url>`) and asserts:
1. **Zero Runtime Errors**: Zero `console.error` messages and zero uncaught `pageerror` exceptions across the full run.
2. **Initial Render Fidelity**: Chrome bar controls, address pill, blurred backdrop, welcome card, `Let's start 🚀` CTA, and `<details>` transcript containing all 39 items.
3. **Full 39-Step Progression**: Walks Intro → Steps 1–39 → Outro, checking exact step counters (`1/40`..`39/40`), active screen IDs (`01`..`26`), and single-modal rendering on modal screens.
4. **Zoom & Pan Geometry**: Verifies `scale(2.5)` matrix transform and projected spotlight bounds on Step 2.
5. **Interactive Mechanics**: Verifies background-click nudge class `.targetNudged` and `45ms/char` simulated typing + auto-advance on all four `fill` steps (`Simple article`, `title`, `body`, `cover`).
6. **Navigation & Ergonomics**: Verifies `Restart`, `Previous`/`Next`, and `ArrowLeft`/`ArrowRight` keyboard controls.
7. **Responsive Mobile Chrome**: Verifies button hit-targets (`24×24px`), hidden decorative dots, and zero overflow/overlap at `320×568` and narrow container widths.

Optional screenshot export for visual regression review:

```bash
node tests/verify-tour.mjs --screenshots ./tmp/tour-shots
```
