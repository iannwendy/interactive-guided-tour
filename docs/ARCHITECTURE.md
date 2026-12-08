# System Architecture & Component Design

This document details the internal architecture of the `InteractiveDemo` guided-tour engine, its state machine, DOM layering, visual scene isolation, keyboard/focus management, theming, and accessibility contracts.

---

## 1. Architectural Principles

1. **Declarative Data Drives All Behavior**: Every screen transition, highlight region, zoom level, interaction mode, and text prompt is encoded in a single immutable `TourDefinition` JSON object. No step-specific business logic is hard-coded inside `InteractiveDemo.tsx`.
2. **Zero External Runtime Dependencies**: Aside from React itself, all positioning, edge clamping, zoom/pan transforms, animations, rich-text formatting, and SVG icons are implemented natively using standard Web APIs (`IntersectionObserver`, `Fullscreen API`, `getBoundingClientRect`) and modern CSS (`container-type: inline-size`, `cqw`, `color-mix()`, `box-shadow`).
3. **Decoupled Backdrop vs. Interactive Overlays**: The underlying product UI layer (`StrapiScene` or static screenshots) scales freely via CSS transforms, while interactive targets, spotlights, and callout bubbles live in a sibling overlay coordinate space calculated from projected percentages. This prevents zoomed steps from inflating callout text sizes or pixelating UI controls.
4. **Container-Relative Responsiveness**: All scaling inside the widget derives from its own container width (`cqw` — container query width) rather than the global browser viewport (`vw`), allowing the widget to embed cleanly inside narrow documentation columns, modals, split panes, or full-screen presentations.

---

## 2. DOM Hierarchy & Layering Stack

The root component renders a semantic `<figure class="demo">` divided into three vertical regions:

```text
<figure class="demo" data-theme="light|dark" data-step-index data-step-type data-screen-id>
├── <div class="chrome">                  # 36px browser-frame toolbar (3-column CSS Grid)
│   ├── .chromeSide                       # macOS dots (hidden <=480px) + Prev / Next / Restart buttons
│   ├── .address                          # Centered pill badge with globe icon + tour.title (ellipsis)
│   └── .chromeSide.chromeSideEnd         # Fullscreen toggle button
│
├── <div class="frame">                   # 16:10 interactive stage (container-type: inline-size; overflow: clip)
│   ├── .viewport        [z-index: 0]     # Transform layer: translate(x%, y%) scale(s)
│   │   └── <StrapiScene />               # Non-interactive 1280×800 backdrop (aria-hidden, pointer-events: none)
│   ├── .backdrop        [z-index: 1]     # Blurred overlay rendered only in Intro / Outro states
│   ├── .spotlight       [z-index: 1]     # 200cqw box-shadow cutout rendered only in 'explain' steps
│   ├── .typed           [z-index: 2]     # Simulated text input + blinking caret during 'fill' typing
│   ├── button.target    [z-index: 2]     # Interactive hitbox + centered .hotspot beacon ('click' / 'fill')
│   ├── .bubble          [z-index: 3]     # Floating callout (explain | action | chapter)
│   └── .card            [z-index: 3]     # Centered welcome (Intro) or completion (Outro) card
│
└── <details class="transcript">          # Collapsible semantic <ol> text transcript (hidden in :fullscreen)
    ├── <summary>Read the steps as text</summary>
    └── <ol>...</ol>
```

### Layering Invariants (`z-index`)
- **`z-index: 0` (`.viewport`)**: Always sits at the bottom. Never intercepts clicks directly; clicks on background pixels bubble up to `.frame` to trigger the outside-click nudge handler during interactive steps.
- **`z-index: 1` (`.backdrop`, `.spotlight`)**: Visual dimming layers (`pointer-events: none` on `.spotlight`) that frame focus without blocking interaction.
- **`z-index: 2` (`.target`, `.typed`)**: Interactive hotspot hit-area and simulated typing display.
- **`z-index: 3` (`.bubble`, `.card`)**: Explanatory callouts and Intro/Outro modal cards always float above dimming scrims and hotspots.

---

## 3. Finite State Machine (`stepIndex`)

All tour progression is governed by a single integer state `stepIndex ∈ [-1, N]` where `N = tour.steps.length`:

```mermaid
stateDiagram-v2
    [*] --> Intro: Initial mount (stepIndex = -1)
    Intro --> ActiveStep: Click "Let's start" / Chrome Next / ArrowRight
    ActiveStep --> ActiveStep: Next / Back / Target Click / Fill Complete / Arrow Keys
    ActiveStep --> Outro: Advance past step N-1 (stepIndex = N)
    ActiveStep --> Intro: Click Back on step 0 or Chrome Restart
    Outro --> ActiveStep: Chrome Prev / ArrowLeft
    Outro --> Intro: Click "Restart" or Chrome Restart
```

### State Summary

| State | `stepIndex` | Rendered Overlay | Chrome Buttons Disabled |
| --- | :---: | --- | --- |
| **Intro** | `-1` | `.backdrop` + centered `.card` (`tour.intro.text`, `tour.intro.button`) over `tour.intro.image` | `Previous`, `Restart` |
| **Active (`explain`)** | `0 .. N-1` | `.spotlight` + `.bubbleExplain` with counter `(stepIndex + 1)/(N + 1)`, `Back`, `Next` | None |
| **Active (`chapter`)** | `0 .. N-1` | Centered `.bubbleChapter` with counter and `←` / `→` arrow buttons (no spotlight/target) | None |
| **Active (`click`)** | `0 .. N-1` | Transparent `button.target` with pulsing `.hotspot` + `.bubbleAction` (no footer buttons) | None |
| **Active (`fill`)** | `0 .. N-1` | Same as `click`; clicking target runs simulated typing (`.typed` + `.caret`), then auto-advances | None |
| **Outro** | `N` | `.backdrop` + centered `.card` (`tour.outro.text`, `Restart` button) over `tour.outro.image` | `Next` |

### Atomic Transition Helper (`goToStep`)
Every navigation path (chrome buttons, bubble buttons, hotspot click, typing completion, keyboard arrows, restart) routes through a single `goToStep(nextIndex)` callback:
1. Clears any active typing `setInterval` (`intervalRef`) and post-type `setTimeout` (`timeoutRef`).
2. Resets `typedValue` to `null` and `nudgeCount` to `0`.
3. Clamps `nextIndex` strictly into `[-1, totalSteps]`.

An unmount cleanup effect also calls `clearTypingTimers()`, preventing stray state updates or phantom step jumps if the user navigates rapidly mid-typing or unmounts the widget.

---

## 4. Visual Scene Isolation (`StrapiScene` vs. Static Screenshots)

The demo renders 26 distinct UI states (`01` through `26`) inside `.viewport` via `<StrapiScene screenId={currentScreenId} />`.

### Why a Coordinate-Locked DOM/CSS Scene?
- **Offline & Asset-Free**: Zero binary image files or external CDN dependencies; renders crisply at any zoom factor (including `2.5×` magnification) because all text, borders, and SVG icons remain vector-sharp.
- **Strict Aspect Ratio & Fluid Sizing**: `.scene` locks `aspect-ratio: 1280 / 800` (`16:10`) with `container-type: inline-size`, expressing typography, spacing, sidebar widths, modals, and inputs in `cqw` units so every UI control lands cleanly beneath its step's percentage `rect`.
- **Non-Interactive Contract**: The root element of `StrapiScene` applies `aria-hidden="true"` and `pointer-events: none`, and intentionally avoids native `<button>`, `<input>`, or `<a>` tags. This guarantees:
  1. Screen readers and keyboard tabbing only interact with the tour controls — never with background mock UI.
  2. Clicking anywhere on the background during `click`/`fill` steps reaches `.frame`'s `onClick` handler cleanly to trigger the nudge animation.

### Swapping in Static Screenshots
Because `InteractiveDemo` already receives `image` paths in `TourDefinition`, replacing `<StrapiScene />` with a standard `<img src={...} alt="" draggable={false} />` (or responsive `srcSet` with `1920w` / `3840w` captures) requires changing only a single line inside `.viewport`.

---

## 5. Keyboard Navigation, Focus Management & Fullscreen

### `IntersectionObserver`-Gated Keyboard Shortcuts
Listening globally to `ArrowLeft` / `ArrowRight` without viewport awareness would hijack scrolling or conflict when multiple tutorials exist on the same page. `InteractiveDemo` solves this with an `IntersectionObserver`:
- Observes `figureRef` with `threshold: [0, 0.5, 1]`.
- Tracks visibility in `isVisibleRef.current = entry.intersectionRatio >= 0.5`.
- Keyboard handler only fires when `(isVisibleRef.current || document.fullscreenElement)` is true, no modifier keys (`Alt`, `Ctrl`, `Meta`, `Shift`) are held, and `event.target` is not an `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable` node.

### Scoped Focus Transfer
When `stepIndex` transitions (`stepIndex >= 0`), if focus is already inside `.frame` (`frameRef.current?.contains(document.activeElement)`), focus automatically moves to `primaryActionRef.current` (the `Next` button on `explain`/`chapter` steps, or the hotspot `button.target` on `click`/`fill` steps) using `{ preventScroll: true }`. This keeps keyboard-only users smoothly anchored to the active step without unexpectedly stealing focus from the rest of the page on initial load.

### Fullscreen Mode
- Invokes `figureRef.current.requestFullscreen()` / `document.exitFullscreen()`.
- Under `.demo:fullscreen`, the widget becomes a centered flex column sizing both `.chrome` and `.frame` to:
  ```css
  width: min(100%, calc((100vh - 60px) * 1.6));
  ```
  This preserves the exact `16:10` (`1.6`) aspect ratio while leaving `60px` headroom for the `36px` chrome bar and padding, and hides `.transcript` (`display: none`) to maximize viewport area.
- A `fullscreenchange` listener automatically recalculates bubble edge clamping whenever fullscreen is entered or exited.

---

## 6. Theming & Accessibility

- **Light / Dark Tokens**: Controlled via `data-theme="light" | "dark"` on `<figure class="demo">` (`defaultDark` prop). Accent colors (`--demo-accent`: `#4945ff` light / `#7b79ff` dark; `--demo-accent-hover`: `#271fe0` light / `#6563f0` dark) cascade into buttons, hotspots, chapter cards, action callouts, and `color-mix()` halos.
- **Accessible Transcript**: `<details class="transcript">` renders a native disclosure widget (`Read the steps as text`) containing an ordered `<ol>` of all steps with formatted inline text and explicit `(type “...”)` hints for `fill` steps — ensuring full text searchability, screen-reader parity, and printable fallback.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables all keyframe animations and transitions on `.bubble`, `.hotspot span`, `.hotspot::before`, `.spotlight`, and `.viewport`.
- **Live Status Announcements**: Active callouts carry `role="status"` and target buttons generate clean plain-text `aria-label` strings stripped of markdown markers.
