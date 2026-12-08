# Interactive Guided Tour Engine

A zero-dependency-runtime, declarative **React 18 + TypeScript + CSS Modules** interactive product-tour widget and demo showcasing a 39-step Content-type Builder walkthrough across 26 coordinate-locked UI states.

Designed for technical documentation and product onboarding without third-party SaaS iframes, external animation runtimes, or heavy positioning libraries — powered entirely by a finite state machine, CSS Container Queries (`cqw`), GPU-composited transforms, and pure-CSS keyframe choreography.

---

## Core Capabilities

| Capability | Technical Mechanism |
| --- | --- |
| **Declarative JSON Manifest** | Typed `TourDefinition` (`intro`, `steps[]`, `outro`) using percentage `rect` coordinates normalized to a `16:10` (`1280×800`) reference frame |
| **4 Step Primitives** | `explain` (spotlight + white callout), `chapter` (centered transition card), `click` (pulsing hotspot + action prompt), `fill` (simulated typing + auto-advance) |
| **Smooth Zoom & Pan** | `transform-origin: 0 0` viewport scaling (`scale = min(2.5, 70/w, 70/h)`) with projected overlay coordinates so callout typography never distorts |
| **Spotlight Cutout Scrim** | Single-element rounded cutout using `box-shadow: 0 0 40px 200cqw rgba(0, 0, 0, 0.4)` with `0.35s` cubic-bezier transitions |
| **Pulsing Hotspot & Nudge** | Concentric dual-keyframe beacon (`pulsate` + `pulse-dot`) with React key-remounted triple-pulse nudge when users click outside the target |
| **Simulated Typing Engine** | `45ms/char` `setInterval`, `0.8s steps(1)` blinking caret, `350ms` post-type auto-advance, and deterministic timer teardown on step changes |
| **5-Way Auto-Clamped Callouts** | Priority placement (`right → left → inside → below → above`), post-render `8px` viewport edge clamping, and `@container (max-width: 480px)` bottom docking |
| **Accessibility & Ergonomics** | `IntersectionObserver`-gated `ArrowLeft`/`ArrowRight` navigation, focus transfer, Fullscreen API, `prefers-reduced-motion`, Light/Dark CSS tokens, and semantic `<details>` text transcript |
| **Self-Contained Scene Layer** | 26 `cqw`-scaled DOM/CSS UI states (`StrapiScene`) aligned to percentage coordinates with zero external CDN image dependencies — easily swappable with static `1280×800` screenshots |

---

## High-Level Architecture

```mermaid
flowchart TD
    Manifest["TourDefinition JSON\n(intro, 39 steps, outro, % rects)"] --> Engine["InteractiveDemo.tsx\n(Finite State Machine: stepIndex -1..N)"]

    Engine --> Chrome["Browser Frame Chrome\n(Prev / Next / Restart / Address / Fullscreen)"]
    Engine --> Stage["Interactive Stage (.frame)\ncontainer-type: inline-size"]
    Engine --> Transcript["Accessible Text Transcript\n(<details> + <ol>)"]

    Stage --> Viewport["Transform Viewport (.viewport)\ntranslate(x%, y%) scale(s)"]
    Viewport --> Scene["Visual Backdrop Layer\n(StrapiScene or 1280×800 Images)"]

    Stage --> Overlays["Projected Overlay Stack\n(Overlay Rect = rect × scale + offset)"]
    Overlays --> Spotlight[".spotlight (explain)\n200cqw box-shadow scrim"]
    Overlays --> Target[".target + .hotspot (click / fill)\nPulsing beacon & typed overlay"]
    Overlays --> Bubble[".bubble (5-way + 8px edge clamp)\nAuto-positioned callout"]
    Overlays --> Cards["Intro / Outro Backdrop + Card"]
```

---

## Quick Start

### Prerequisites
- Node.js 20+ and npm

### Run Locally

```bash
npm install
npm run dev
```

Open the local Vite dev URL (default `http://localhost:5173`).

### Production Build & Preview

```bash
npm run build
npm run preview
```

### Validation & Automated E2E Testing

```bash
# Validate tour JSON manifest schema, coordinate bounds, and transcript integrity
npm run tour:verify

# Run headless Chromium Playwright E2E suite (all 39 steps, zoom math, typing, nudge, keyboard, mobile chrome)
npm run verify

# Scaffold a clean starter template for authoring your own product tour
node scripts/tour-cli.mjs --scaffold ./my-new-tour
```

---

## Technical Documentation

- **[Architecture & State Machine](docs/ARCHITECTURE.md)** — Component hierarchy, DOM & `z-index` layering, finite state machine (`-1..N`), timer/focus lifecycle, scene isolation contract, keyboard `IntersectionObserver` gating, Fullscreen layout, and theming.
- **[Animations, Geometry & Responsive Layout](docs/ANIMATIONS_AND_LAYOUT.md)** — Container query typography (`cqw`), viewport zoom/pan math and overlay coordinate projection, `200cqw` spotlight technique, concentric hotspot & nudge choreography, typing engine timing, and 5-way callout placement + `8px` edge clamping.
- **[Tour Schema, Authoring & Testing](docs/TOUR_SCHEMA_AND_AUTHORING.md)** — Complete TypeScript schema reference, `1280×800` coordinate normalization, inline rich-text parser, CLI validation/scaffolding workflow (`scripts/tour-cli.mjs`), and Playwright E2E verification design.

---

## Project Structure

```text
.
├── docs/
│   ├── ARCHITECTURE.md               # System design, FSM, a11y, focus & keyboard mechanics
│   ├── ANIMATIONS_AND_LAYOUT.md      # Zoom/pan math, CSS keyframes, spotlight & clamping
│   └── TOUR_SCHEMA_AND_AUTHORING.md  # Manifest contract, CLI authoring & Playwright testing
├── scripts/
│   └── tour-cli.mjs                  # Zero-dependency schema validator & tour scaffolder CLI
├── src/
│   ├── components/
│   │   ├── InteractiveDemo.tsx       # Core guided-tour engine & state machine
│   │   ├── InteractiveDemo.module.css# Container queries, spotlight, beacons & motion rules
│   │   ├── StrapiScene.tsx           # 26 coordinate-locked 1280×800 UI scene states
│   │   └── StrapiScene.module.css    # Fluid cqw styling for scene states
│   ├── data/
│   │   ├── contentTypeBuilderTour.json # 39-step declarative tour manifest
│   │   └── contentTypeBuilderTour.ts   # Typed manifest export
│   ├── types/
│   │   └── tour.ts                   # TourDefinition, TourStep, Rect interfaces
│   ├── App.tsx                       # Demo host page layout
│   ├── App.css                       # Page framing styles
│   └── main.tsx                      # React root mount
├── tests/
│   └── verify-tour.mjs               # Playwright Chromium end-to-end verification suite
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Tech Stack

- **UI & Engine:** React 18, TypeScript 5 (strict mode), CSS Modules with native CSS Container Queries (`cqw`) and `color-mix()`
- **Bundler:** Vite 6
- **Tooling & QA:** Zero-dependency Node.js ESM CLI (`scripts/tour-cli.mjs`), Playwright (`tests/verify-tour.mjs`)
