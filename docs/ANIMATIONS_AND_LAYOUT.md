# Animations, Geometry & Responsive Layout

This document breaks down the mathematical formulas, CSS Container Query techniques, keyframe choreography, and DOM measurement logic that power the widget's smooth visual experience.

---

## 1. Container-Query Fluid Typography (`cqw`)

The widget defines two CSS containment contexts in `src/components/InteractiveDemo.module.css`:

1. **Outer Widget Container (`.demo`)**:
   ```css
   .demo {
     container: demo / inline-size;
   }
   ```
   Used by `@container demo (max-width: 480px)` to hide the decorative macOS window dots (`.dots`) and tighten address pill padding so navigation buttons never collapse on narrow mobile viewports (`320px–480px`).

2. **Stage Container (`.frame`)**:
   ```css
   .frame {
     container-type: inline-size;
     --explain-size: clamp(13.79px, calc(8.36px + 0.881cqw), 20.7px);
     --action-size:  clamp(18.67px, calc(17.07px + 0.259cqw), 20.7px);
     --intro-size:   clamp(15.41px, calc(13.54px + 0.304cqw), 17.79px);
   }
   ```
   Every callout padding, width (`16em`, `13.75em`, `18.75em`), arrow triangle (`0.6em`), border-radius (`0.5em`), and button height is sized in `em` relative to these three fluid root tokens. As a result, resizing the embed from a `600px` docs column to a `1400px` fullscreen display scales typography and callout proportions continuously without breakpoint jumps.

---

## 2. Viewport Zoom & Pan Math (`computeViewport`)

When a step sets `zoom: true` alongside a percentage bounding box `rect = { x, y, w, h }`, `computeViewport(step)` in `src/components/InteractiveDemo.tsx` computes both:
- the CSS `transform` applied to `.viewport` (`transform-origin: 0 0`), and
- the **projected `overlayRect`** in unscaled `.frame` coordinates.

### Formulas

```ts
const scale = Math.min(2.5, 70 / rect.w, 70 / rect.h);
const clampPan = (desired: number, minBound: number) =>
  Math.min(0, Math.max(minBound, desired));

const x = clampPan(6 - rect.x * scale, 100 - 100 * scale);
const y = clampPan(6 - rect.y * scale, 100 - 100 * scale);

const overlayRect = {
  x: rect.x * scale + x,
  y: rect.y * scale + y,
  w: rect.w * scale,
  h: rect.h * scale,
};
```

### Why This Design Works So Well
1. **Bounded Magnification**: `70 / rect.w` and `70 / rect.h` ensure the highlighted region occupies at most `70%` of the frame width or height, while `Math.min(2.5, ...)` caps zoom at `2.5×` so UI details never become overly magnified.
2. **Edge-Safe Panning**: Target placement aims for a `6%` top-left visual margin (`6 - rect.x * scale`), clamped to `[100 - 100 * scale, 0]` so the zoomed backdrop **never exposes empty canvas** beyond any edge of the `16:10` stage.
3. **Unscaled Overlay Crispness**: Applying `translate(x%, y%) scale(s)` exclusively to `.viewport` (`transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)`) while projecting `overlayRect` onto the sibling overlay layer keeps spotlight radii, hotspot rings, and callout text crisp at `1×` native resolution.

### Worked Example (Step 2)
Given `rect = { x: 5.47, y: 8.88, w: 15.86, h: 11 }` and `zoom: true`:
- `scale = min(2.5, 70 / 15.86, 70 / 11) = min(2.5, 4.414, 6.364) = 2.5`
- `x = clampPan(6 - 5.47 * 2.5, 100 - 250) = clampPan(-7.675, -150) = -7.675%`
- `y = clampPan(6 - 8.88 * 2.5, 100 - 250) = clampPan(-16.2, -150) = -16.2%`
- `.viewport` transform: `translate(-7.675%, -16.2%) scale(2.5)`
- Projected `.spotlight` rect: `left: 6%; top: 6%; width: 39.65%; height: 27.5%`

---

## 3. Single-Element Spotlight Cutout (`200cqw` Scrim)

Instead of an SVG `<mask>` or four separate dimming rectangles around the highlighted area, `explain` steps render a single `<div class="spotlight">` positioned at `overlayRect`:

```css
.spotlight {
  border-radius: 8px;
  box-shadow: 0 0 40px 200cqw rgba(0, 0, 0, 0.4);
  pointer-events: none;
  transition:
    left 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    top 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    width 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    height 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 1;
}
```

- Because `.frame` sets `overflow: clip`, a `200cqw` spread radius guarantees the dark scrim (`rgba(0, 0, 0, 0.4)`) fills the entire stage from any highlight position, while the `40px` blur softens the cutout rim.
- Because the same `.spotlight` DOM node persists across consecutive `explain` steps (Steps 1 → 8, Steps 35 → 36), CSS smoothly interpolates its position and size with zero JavaScript animation loops.

---

## 4. Concentric Hotspot Beacon & Outside-Click Nudge

Interactive `click` and `fill` steps place a transparent `<button class="target">` across `overlayRect`, with a centered `.hotspot` indicator (`clamp(26px, 20.5px + 0.893cqw, 33px)`):

### Keyframe Inventory

| Keyframe | Animation Rule | Element | Visual Effect |
| --- | --- | --- | --- |
| `pulsate` | `1s ease-out infinite` | `.hotspot::before` | Outer `3px` accent ring expands `scale(1) → scale(2)` while fading `opacity: 1 → 0` |
| `pulse-dot` | `1s ease-in-out infinite alternate` | `.hotspot span` | Inner `6px` accent donut breathes gently `scale(0.85) ↔ scale(1)` |
| `blink` | `0.8s steps(1) infinite` | `.caret` | Hard-stepped text cursor blink during simulated typing |
| `appear` | `0.2s` | `.bubble` | Fast opacity fade-in (`0 → 1`) on every step remount (`key={stepIndex}`) |

### Outside-Click Nudge Mechanism
If a user clicks anywhere on `.frame` during a `click` or `fill` step outside a `<button>` and outside `.bubble`:
1. `.frame`'s `onClick` increments `nudgeCount`.
2. `button.target` uses `key={`${stepIndex}-${nudgeCount}`}` and conditionally applies `.targetNudged`.
3. Changing the React `key` cleanly remounts the target button, immediately restarting the chained CSS animation:
   ```css
   .targetNudged .hotspot::before {
     animation:
       0.4s ease-out 3 pulsate,
       1s ease-out 1.2s infinite pulsate;
   }
   ```
   This emits **3 rapid attention-grabbing pulses** (`0.4s × 3 = 1.2s`), then seamlessly resumes the steady `1s infinite` idle pulse right at `1.2s`.

---

## 5. Simulated Typing Engine (`fill` Steps)

When the user clicks the hotspot on a `fill` step (such as typing `"Simple article"`, `"title"`, `"body"`, or `"cover"`):
1. Guard check `if (typedValue !== null) return;` prevents duplicate intervals from rapid double-clicks.
2. Initializes `typedValue = ""` so `.typed` mounts immediately over `overlayRect` with a blinking `1px` `.caret`.
3. A `45ms` `setInterval` reveals `fullValue.slice(0, charCount)` one character at a time.
4. Once `charCount >= fullValue.length`, the interval clears and a `350ms` `setTimeout` lets the user register the completed text before invoking `goToStep(stepIndex + 1)`.
5. Navigating away mid-typing (via Prev/Next/Restart/Arrow keys) immediately clears both timers inside `goToStep`.

---

## 6. 5-Way Callout Auto-Placement & `8px` Edge Clamping

### Step 1: Deterministic Priority Placement (`getBubblePlacement`)
For every non-chapter step with an `overlayRect`, placement evaluates available percentage space around the target in strict priority order:

| Priority | Placement | Condition | Anchor `(left%, top%)` | CSS Offset (`transform`) | Arrow Pointer |
| :---: | :---: | --- | --- | --- | :---: |
| 1 | `right` | `100 - (x + w) >= 30` | `(x + w, y + h/2)` | `translate(0.9em, -50%)` | Left edge |
| 2 | `left` | `x >= 30` | `(x, y + h/2)` | `translate(calc(-100% - 0.9em), -50%)` | Right edge |
| 3 | `inside` | `w * h > 2500` | `(x + w/2, y + h/2)` | `translate(-50%, -50%)` | Hidden |
| 4 | `below` | `100 - (y + h) >= 25` | `(x + w/2, y + h)` | `translate(-50%, 0.9em)` | Top edge |
| 5 | `above` | Fallback | `(x + w/2, y)` | `translate(-50%, calc(-100% - 0.9em))` | Bottom edge |

`chapter` steps always use `center` (`left: 50%; top: 50%; transform: translate(-50%, -50%)`) with no arrow pointer.

### Step 2: Post-Render `8px` Viewport Clamping
Percentage placement alone can still push tall callouts near top/bottom edges (especially after `2.5×` zoom). A `useEffect` hook runs on every `stepIndex` change, `window` `resize`, and `fullscreenchange`:

```ts
bubbleEl.style.translate = '';
const b = bubbleEl.getBoundingClientRect();
const f = frameEl.getBoundingClientRect();

const dx =
  Math.max(0, f.left + 8 - b.left) -
  Math.max(0, b.right - (f.right - 8));
const dy =
  Math.max(0, f.top + 8 - b.top) -
  Math.max(0, b.bottom - (f.bottom - 8));

if (dx || dy) {
  bubbleEl.style.translate = `${dx}px ${dy}px`;
}
```

Using the independent CSS `translate` property preserves the placement class's `transform: translate(...)` offset without overwriting it.

### Step 3: Narrow-Container Mobile Docking (`<= 480px`)
When `.frame` shrinks to `<= 480px` wide, floating callouts beside targets become cramped. A container query switches all bubbles to a full-width bottom sheet anchored inside the frame:

```css
@container (max-width: 480px) {
  .bubble {
    bottom: 8px;
    left: 50% !important;
    max-width: none;
    top: auto !important;
    transform: translateX(-50%);
    width: calc(100% - 16px);
  }
  .bubble::before {
    display: none;
  }
}
```

---

## 7. Reduced Motion & Accessibility Guarantees

Under `@media (prefers-reduced-motion: reduce)`, all CSS transitions and keyframe animations on `.bubble`, `.hotspot span`, `.hotspot::before`, `.spotlight`, and `.viewport` are disabled cleanly (`animation: none; transition: none;`), ensuring step transitions remain instant and comfortable for motion-sensitive users.
