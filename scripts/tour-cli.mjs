#!/usr/bin/env node
/**
 * Interactive Guided Tour — Schema Validator & Starter Scaffolder
 * Zero-dependency Node.js ESM CLI.
 *
 * Usage:
 *   node scripts/tour-cli.mjs --verify [--file path/to/tour.json]
 *   node scripts/tour-cli.mjs --scaffold <targetDir>
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const VALID_STEP_TYPES = new Set(['explain', 'chapter', 'click', 'fill']);

function printHelp() {
  console.log(`Interactive Guided Tour CLI

Usage:
  node scripts/tour-cli.mjs --verify [--file <path>]
      Validate a tour JSON manifest against the InteractiveDemo schema
      (defaults to src/data/contentTypeBuilderTour.json) and print an
      ordered plain-text transcript summary.

  node scripts/tour-cli.mjs --scaffold <targetDir>
      Generate a clean standalone starter template (tour-schema.json,
      InteractiveDemo.blueprint.tsx, InteractiveDemo.module.css, README.md)
      in <targetDir> for building a new interactive tour from scratch.

  node scripts/tour-cli.mjs --help
      Show this help message.
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let mode = null;
  let file = 'src/data/contentTypeBuilderTour.json';
  let scaffoldDir = null;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      return { mode: 'help' };
    }
    if (arg === '--verify') {
      mode = 'verify';
    } else if (arg === '--file') {
      const next = args[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Missing path argument after --file');
      }
      file = next;
      i += 1;
    } else if (arg === '--scaffold') {
      mode = 'scaffold';
      const next = args[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Missing target directory argument after --scaffold');
      }
      scaffoldDir = next;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!mode) {
    throw new Error('Specify either --verify or --scaffold <targetDir> (or --help)');
  }

  return { mode, file, scaffoldDir };
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isFiniteNumber(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

function extractScreenId(imagePath) {
  if (!isNonEmptyString(imagePath)) return null;
  const parts = imagePath.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : null;
}

function stripMarkdownForTranscript(text) {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n+/g, ' ');
}

function validateTourManifest(data) {
  const errors = [];
  const warnings = [];

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { errors: ['Root manifest must be a JSON object.'], warnings };
  }

  if (!isNonEmptyString(data.id)) {
    errors.push('Missing or empty string field: "id".');
  }
  if (!isNonEmptyString(data.title)) {
    errors.push('Missing or empty string field: "title".');
  }
  if (!isFiniteNumber(data.width) || data.width <= 0) {
    errors.push('Field "width" must be a positive number.');
  }
  if (!isFiniteNumber(data.height) || data.height <= 0) {
    errors.push('Field "height" must be a positive number.');
  }

  // Validate intro
  if (!data.intro || typeof data.intro !== 'object') {
    errors.push('Missing "intro" object.');
  } else {
    if (!isNonEmptyString(data.intro.text)) {
      errors.push('Missing or empty "intro.text".');
    }
    if (!isNonEmptyString(data.intro.button)) {
      errors.push('Missing or empty "intro.button".');
    }
    if (!isNonEmptyString(data.intro.image)) {
      errors.push('Missing or empty "intro.image".');
    }
  }

  // Validate outro
  if (!data.outro || typeof data.outro !== 'object') {
    errors.push('Missing "outro" object.');
  } else {
    if (!isNonEmptyString(data.outro.text)) {
      errors.push('Missing or empty "outro.text".');
    }
    if (!isNonEmptyString(data.outro.image)) {
      errors.push('Missing or empty "outro.image".');
    }
  }

  // Validate steps
  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    errors.push('Field "steps" must be a non-empty array.');
    return { errors, warnings };
  }

  if (data.id === 'content-type-builder' && data.steps.length !== 39) {
    errors.push(
      `Expected 39 steps for "content-type-builder" tour, found ${data.steps.length}.`
    );
  }

  const screenIds = new Set();

  data.steps.forEach((step, idx) => {
    const stepNum = idx + 1;
    const prefix = `steps[${idx}] (Step ${stepNum})`;

    if (!step || typeof step !== 'object' || Array.isArray(step)) {
      errors.push(`${prefix}: step must be an object.`);
      return;
    }

    if (!VALID_STEP_TYPES.has(step.type)) {
      errors.push(
        `${prefix}: invalid type "${step.type}". Expected one of: explain, chapter, click, fill.`
      );
    }

    if (!isNonEmptyString(step.image)) {
      errors.push(`${prefix}: missing or empty "image".`);
    } else {
      const screenId = extractScreenId(step.image);
      if (!screenId) {
        errors.push(`${prefix}: could not extract screen ID from "${step.image}".`);
      } else {
        screenIds.add(screenId);
      }
    }

    if (!isNonEmptyString(step.text)) {
      errors.push(`${prefix}: missing or empty "text".`);
    }

    if (step.zoom !== undefined && typeof step.zoom !== 'boolean') {
      errors.push(`${prefix}: optional "zoom" must be a boolean if provided.`);
    }

    if (step.type === 'chapter') {
      if (step.rect !== undefined) {
        warnings.push(`${prefix}: "chapter" step normally omits "rect".`);
      }
    } else if (VALID_STEP_TYPES.has(step.type)) {
      if (!step.rect || typeof step.rect !== 'object') {
        errors.push(`${prefix}: "${step.type}" step requires a "rect" object.`);
      } else {
        const { x, y, w, h } = step.rect;
        for (const [key, val] of Object.entries({ x, y, w, h })) {
          if (!isFiniteNumber(val)) {
            errors.push(`${prefix}: rect.${key} must be a finite number.`);
          }
        }
        if (isFiniteNumber(x) && (x < 0 || x > 100)) {
          errors.push(`${prefix}: rect.x (${x}) out of bounds [0..100].`);
        }
        if (isFiniteNumber(y) && (y < 0 || y > 100)) {
          errors.push(`${prefix}: rect.y (${y}) out of bounds [0..100].`);
        }
        if (isFiniteNumber(w) && (w <= 0 || w > 100)) {
          errors.push(`${prefix}: rect.w (${w}) must be in (0..100].`);
        }
        if (isFiniteNumber(h) && (h <= 0 || h > 100)) {
          errors.push(`${prefix}: rect.h (${h}) must be in (0..100].`);
        }
        if (isFiniteNumber(x) && isFiniteNumber(w) && x + w > 100.01) {
          errors.push(`${prefix}: rect.x + rect.w (${(x + w).toFixed(2)}) exceeds 100%.`);
        }
        if (isFiniteNumber(y) && isFiniteNumber(h) && y + h > 100.01) {
          errors.push(`${prefix}: rect.y + rect.h (${(y + h).toFixed(2)}) exceeds 100%.`);
        }
      }
    }

    if (step.type === 'fill') {
      if (!isNonEmptyString(step.value)) {
        errors.push(`${prefix}: "fill" step requires a non-empty string "value".`);
      }
    }
  });

  if (data.id === 'content-type-builder' && screenIds.size !== 26) {
    warnings.push(
      `Expected 26 distinct screen IDs (01..26) for "content-type-builder", found ${screenIds.size}.`
    );
  }

  return { errors, warnings, screenIds: Array.from(screenIds).sort() };
}

async function runVerify(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  let raw;
  try {
    raw = await fs.readFile(resolved, 'utf8');
  } catch (err) {
    console.error(`ERROR: Could not read manifest at ${resolved}: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`ERROR: Invalid JSON in ${resolved}: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const { errors, warnings, screenIds } = validateTourManifest(data);

  if (errors.length > 0) {
    console.error(`VERIFICATION FAILED (${errors.length} error(s)) for ${resolved}:`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    if (warnings.length > 0) {
      console.warn('Warnings:');
      for (const warn of warnings) {
        console.warn(`  - ${warn}`);
      }
    }
    process.exitCode = 1;
    return;
  }

  const countsByType = data.steps.reduce((acc, s) => {
    acc[s.type] = (acc[s.type] || 0) + 1;
    return acc;
  }, {});

  console.log(`VERIFICATION PASSED: ${resolved}`);
  console.log(`  Tour ID    : ${data.id}`);
  console.log(`  Title      : ${data.title}`);
  console.log(`  Dimensions : ${data.width}x${data.height}`);
  console.log(`  Total Steps: ${data.steps.length} (counter range 1/${data.steps.length + 1} .. ${data.steps.length}/${data.steps.length + 1})`);
  console.log(
    `  Step Types : ${Object.entries(countsByType)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ')}`
  );
  console.log(`  Screens    : ${screenIds.length} unique (${screenIds.join(', ')})`);

  if (warnings.length > 0) {
    console.warn('Warnings:');
    for (const warn of warnings) {
      console.warn(`  - ${warn}`);
    }
  }

  console.log('\n--- Ordered Plain-Text Transcript Summary ---');
  console.log(`[Intro] ${data.intro.text} [${data.intro.button}]`);
  data.steps.forEach((step, idx) => {
    const screenId = extractScreenId(step.image);
    const plain = stripMarkdownForTranscript(step.text);
    const fillSuffix = step.type === 'fill' ? ` (type "${step.value}")` : '';
    const zoomTag = step.zoom ? ' [zoom]' : '';
    console.log(
      `${String(idx + 1).padStart(2, ' ')}. [${step.type}${zoomTag} | screen ${screenId}] ${plain}${fillSuffix}`
    );
  });
  console.log(`[Outro] ${data.outro.text}`);
}

function getScaffoldTemplates() {
  const tourSchema = {
    id: 'sample-product-tour',
    title: 'Sample Product Overview',
    width: 1280,
    height: 800,
    intro: {
      text: 'Welcome to the guided tour of your product!',
      button: "Let's start 🚀",
      image: '/screens/01',
    },
    steps: [
      {
        type: 'explain',
        image: '/screens/01',
        text: 'This **navigation sidebar** lets users switch between workspaces.',
        rect: { x: 4, y: 0, w: 20, h: 100 },
      },
      {
        type: 'explain',
        image: '/screens/01',
        text: 'Use the **Save** button to persist pending changes.',
        rect: { x: 5.5, y: 9, w: 15, h: 11 },
        zoom: true,
      },
      {
        type: 'chapter',
        image: '/screens/01',
        text: "Let's create your first record together!",
      },
      {
        type: 'click',
        image: '/screens/02',
        text: 'Click on *New Entry* to begin.',
        rect: { x: 20, y: 28, w: 15, h: 5 },
      },
      {
        type: 'fill',
        image: '/screens/03',
        text: 'Name your new entry.',
        rect: { x: 20, y: 46, w: 29, h: 5 },
        value: 'Sample item',
      },
    ],
    outro: {
      text: 'Thank you for following this guided tour!',
      image: '/screens/03',
    },
  };

  const blueprintTsx = `import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from './InteractiveDemo.module.css';

export type StepType = 'explain' | 'chapter' | 'click' | 'fill';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TourStep {
  type: StepType;
  image: string;
  text: string;
  rect?: Rect;
  zoom?: boolean;
  value?: string;
}

export interface TourDefinition {
  id: string;
  title: string;
  width: number;
  height: number;
  intro: { text: string; button: string; image: string };
  steps: TourStep[];
  outro: { text: string; image: string };
}

function computeZoom(step: TourStep | null) {
  const rect = step?.rect;
  if (!rect || !step?.zoom) {
    return { scale: 1, x: 0, y: 0, rect };
  }
  const scale = Math.min(2.5, 70 / rect.w, 70 / rect.h);
  const clamp = (val: number, min: number) => Math.min(0, Math.max(min, val));
  const x = clamp(6 - rect.x * scale, 100 - 100 * scale);
  const y = clamp(6 - rect.y * scale, 100 - 100 * scale);
  return {
    scale,
    x,
    y,
    rect: {
      x: rect.x * scale + x,
      y: rect.y * scale + y,
      w: rect.w * scale,
      h: rect.h * scale,
    },
  };
}

function computeBubblePlacement(rect?: Rect) {
  if (!rect) return { side: 'center' as const };
  const rightSpace = 100 - (rect.x + rect.w);
  const bottomSpace = 100 - (rect.y + rect.h);
  if (rightSpace >= 30) return { side: 'right' as const, left: rect.x + rect.w, top: rect.y + rect.h / 2 };
  if (rect.x >= 30) return { side: 'left' as const, left: rect.x, top: rect.y + rect.h / 2 };
  if (rect.w * rect.h > 2500) return { side: 'inside' as const, left: rect.x + rect.w / 2, top: rect.y + rect.h / 2 };
  if (bottomSpace >= 25) return { side: 'below' as const, left: rect.x + rect.w / 2, top: rect.y + rect.h };
  return { side: 'above' as const, left: rect.x + rect.w / 2, top: rect.y };
}

function FormattedText({ text }: { text: string }) {
  return (
    <>
      {text.split('\\n').map((line, lineIdx) => (
        <React.Fragment key={lineIdx}>
          {lineIdx > 0 && <br />}
          {line.split(/(\\*\\*[^*]+\\*\\*|\\*[^*]+\\*|\\[[^\\]]+\\]\\([^)]+\\))/g).map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={idx}>{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith('*') && part.endsWith('*')) {
              return <em key={idx}>{part.slice(1, -1)}</em>;
            }
            const link = part.match(/^\\[([^\\]]+)\\]\\(([^)]+)\\)$/);
            if (link) {
              return (
                <a key={idx} href={link[2]} target="_blank" rel="noreferrer">
                  {link[1]}
                </a>
              );
            }
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          })}
        </React.Fragment>
      ))}
    </>
  );
}

export function InteractiveDemo({ tour }: { tour: TourDefinition }) {
  const [stepIndex, setStepIndex] = useState(-1);
  const [typedText, setTypedText] = useState<string | null>(null);
  const [nudgeCount, setNudgeCount] = useState(0);

  const figureRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const totalSteps = tour.steps.length;
  const activeStep = stepIndex >= 0 && stepIndex < totalSteps ? tour.steps[stepIndex] : null;
  const isIntro = stepIndex === -1;
  const isOutro = stepIndex === totalSteps;

  const clearTypingTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const goToStep = useCallback(
    (next: number) => {
      clearTypingTimers();
      setTypedText(null);
      setNudgeCount(0);
      setStepIndex(Math.max(-1, Math.min(totalSteps, next)));
    },
    [clearTypingTimers, totalSteps]
  );

  useEffect(() => clearTypingTimers, [clearTypingTimers]);

  const handleActionClick = useCallback(() => {
    if (!activeStep) return;
    if (activeStep.type !== 'fill') {
      goToStep(stepIndex + 1);
      return;
    }
    if (typedText !== null) return;
    const value = activeStep.value ?? '';
    let charIndex = 0;
    setTypedText('');
    intervalRef.current = window.setInterval(() => {
      charIndex += 1;
      setTypedText(value.slice(0, charIndex));
      if (charIndex >= value.length) {
        clearTypingTimers();
        timeoutRef.current = window.setTimeout(() => goToStep(stepIndex + 1), 350);
      }
    }, 45);
  }, [activeStep, clearTypingTimers, goToStep, stepIndex, typedText]);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.intersectionRatio >= 0.5;
      },
      { threshold: [0, 0.5, 1] }
    );
    observer.observe(figure);

    const onKeyDown = (e: KeyboardEvent) => {
      if (!(isVisibleRef.current || document.fullscreenElement)) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
        return;
      }
      if (e.key === 'ArrowRight' && stepIndex < totalSteps) {
        e.preventDefault();
        goToStep(stepIndex + 1);
      } else if (e.key === 'ArrowLeft' && stepIndex > -1) {
        e.preventDefault();
        goToStep(stepIndex - 1);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [goToStep, stepIndex, totalSteps]);

  useEffect(() => {
    const clampBubble = () => {
      const bubble = bubbleRef.current;
      const frame = frameRef.current;
      if (!bubble || !frame) return;
      bubble.style.translate = '';
      const bRect = bubble.getBoundingClientRect();
      const fRect = frame.getBoundingClientRect();
      const dx = Math.max(0, fRect.left + 8 - bRect.left) - Math.max(0, bRect.right - (fRect.right - 8));
      const dy = Math.max(0, fRect.top + 8 - bRect.top) - Math.max(0, bRect.bottom - (fRect.bottom - 8));
      if (dx || dy) {
        bubble.style.translate = \`\${dx}px \${dy}px\`;
      }
    };
    clampBubble();
    window.addEventListener('resize', clampBubble);
    document.addEventListener('fullscreenchange', clampBubble);
    return () => {
      window.removeEventListener('resize', clampBubble);
      document.removeEventListener('fullscreenchange', clampBubble);
    };
  }, [stepIndex]);

  const currentImage = isIntro ? tour.intro.image : isOutro ? tour.outro.image : activeStep!.image;
  const zoomState = computeZoom(activeStep);
  const overlayRect = zoomState.rect;
  const isAction = activeStep?.type === 'click' || activeStep?.type === 'fill';
  const isChapter = activeStep?.type === 'chapter';
  const placement = isChapter ? { side: 'center' as const } : computeBubblePlacement(overlayRect);
  const rectStyle = overlayRect
    ? { left: \`\${overlayRect.x}%\`, top: \`\${overlayRect.y}%\`, width: \`\${overlayRect.w}%\`, height: \`\${overlayRect.h}%\` }
    : undefined;

  return (
    <figure ref={figureRef} className={styles.demo} aria-label={tour.title}>
      <div className={styles.chrome}>
        <div className={styles.chromeSide}>
          <span className={styles.dots} aria-hidden="true">
            <i /><i /><i />
          </span>
          <button type="button" className={styles.chromeButton} onClick={() => goToStep(stepIndex - 1)} disabled={isIntro} aria-label="Previous step">←</button>
          <button type="button" className={styles.chromeButton} onClick={() => goToStep(stepIndex + 1)} disabled={isOutro} aria-label="Next step">→</button>
          <button type="button" className={styles.chromeButton} onClick={() => goToStep(-1)} disabled={isIntro} aria-label="Restart">↻</button>
        </div>
        <span className={styles.address}>{tour.title}</span>
        <div className={\`\${styles.chromeSide} \${styles.chromeSideEnd}\`}>
          <button
            type="button"
            className={styles.chromeButton}
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : figureRef.current?.requestFullscreen?.())}
            aria-label="Toggle full screen"
          >
            ⛶
          </button>
        </div>
      </div>

      <div
        ref={frameRef}
        className={styles.frame}
        onClick={(e) => {
          const el = e.target as HTMLElement;
          if (!isAction || el.closest('button') || bubbleRef.current?.contains(el)) return;
          setNudgeCount((c) => c + 1);
        }}
      >
        <div className={styles.viewport} style={{ transform: \`translate(\${zoomState.x}%, \${zoomState.y}%) scale(\${zoomState.scale})\` }}>
          <img className={styles.screen} src={\`\${currentImage}.webp\`} width={tour.width} height={tour.height} alt="" draggable={false} />
        </div>

        {(isIntro || isOutro) && <div className={styles.backdrop} aria-hidden="true" />}
        {activeStep?.type === 'explain' && overlayRect && <div className={styles.spotlight} style={rectStyle} aria-hidden="true" />}

        {isAction && overlayRect && (
          <>
            {typedText !== null && (
              <div className={styles.typed} style={rectStyle} aria-hidden="true">
                {typedText}
                <span className={styles.caret} />
              </div>
            )}
            <button
              key={\`\${stepIndex}-\${nudgeCount}\`}
              ref={targetRef}
              type="button"
              className={\`\${styles.target} \${nudgeCount > 0 ? styles.targetNudged : ''}\`}
              style={rectStyle}
              onClick={handleActionClick}
              aria-label={activeStep.text.replace(/[*[\\]]|\\(.*?\\)/g, '')}
            >
              <span className={styles.hotspot} aria-hidden="true"><span /></span>
            </button>
          </>
        )}

        {activeStep && (
          <div
            ref={bubbleRef}
            className={\`\${styles.bubble} \${isAction ? styles.bubbleAction : isChapter ? styles.bubbleChapter : styles.bubbleExplain} \${styles[\`bubble_\${placement.side}\`]}\`}
            style={placement.side === 'center' ? undefined : { left: \`\${placement.left}%\`, top: \`\${placement.top}%\` }}
            role="status"
          >
            <div className={styles.bubbleText}><FormattedText text={activeStep.text} /></div>
            {activeStep.type === 'explain' && (
              <div className={styles.bubbleFooter}>
                <span className={styles.counter}>{stepIndex + 1}/{totalSteps + 1}</span>
                <button type="button" className={styles.backButton} onClick={() => goToStep(stepIndex - 1)}>Back</button>
                <button type="button" className={styles.nextButton} onClick={() => goToStep(stepIndex + 1)}>Next</button>
              </div>
            )}
            {isChapter && (
              <div className={styles.bubbleFooter}>
                <span className={styles.counter}>{stepIndex + 1}/{totalSteps + 1}</span>
                <button type="button" className={styles.arrowButton} onClick={() => goToStep(stepIndex - 1)} aria-label="Back">←</button>
                <button type="button" className={styles.arrowButton} onClick={() => goToStep(stepIndex + 1)} aria-label="Next">→</button>
              </div>
            )}
          </div>
        )}

        {isIntro && (
          <div className={styles.card}>
            <p className={styles.cardText}><FormattedText text={tour.intro.text} /></p>
            <button type="button" className={styles.startButton} onClick={() => goToStep(0)}>{tour.intro.button}</button>
          </div>
        )}

        {isOutro && (
          <div className={styles.card}>
            <p className={styles.cardText}><FormattedText text={tour.outro.text} /></p>
            <button type="button" className={styles.restartButton} onClick={() => goToStep(-1)}>↻ Restart</button>
          </div>
        )}
      </div>

      <details className={styles.transcript}>
        <summary>Read the steps as text</summary>
        <ol>
          {tour.steps.map((step, i) => (
            <li key={i}>
              <FormattedText text={step.text} />
              {step.type === 'fill' && <> (type “{step.value}”)</>}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  );
}
`;

  const blueprintCss = `.demo {
  container: demo / inline-size;
  margin: 0 0 2rem;
  --demo-accent: #4945ff;
  --demo-accent-hover: #271fe0;
  background: #ffffff;
  border: 1px solid #dcdce4;
  border-radius: 10px;
  font-family: Inter, system-ui, -apple-system, sans-serif;
  overflow: hidden;
}

.chrome {
  align-items: center;
  background: #ffffff;
  border-bottom: 1px solid #eaeae4;
  display: grid;
  gap: 8px;
  grid-template-columns: 1fr minmax(0, auto) 1fr;
  height: 36px;
  padding: 0 10px;
}

.chromeSide {
  align-items: center;
  display: flex;
  gap: 2px;
  min-width: 0;
}

.chromeSideEnd {
  justify-content: flex-end;
}

.dots {
  display: inline-flex;
  gap: 6px;
  margin-right: 10px;
}

.dots i {
  background: #d4d4d8;
  border-radius: 50%;
  height: 10px;
  width: 10px;
}

.chromeButton {
  align-items: center;
  background: none;
  border: 0;
  border-radius: 4px;
  color: #52525b;
  cursor: pointer;
  display: inline-flex;
  height: 24px;
  justify-content: center;
  padding: 0;
  width: 24px;
}

.chromeButton:hover:not(:disabled) {
  background: rgba(127, 127, 127, 0.15);
}

.chromeButton:disabled {
  cursor: default;
  opacity: 0.35;
}

.address {
  align-items: center;
  background: #f4f4f5;
  border-radius: 5.25px;
  color: #000000;
  display: inline-flex;
  font-size: 10.5px;
  font-weight: 500;
  gap: 5.25px;
  height: 21px;
  justify-self: center;
  line-height: 1;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  padding: 0 21px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.frame {
  container-type: inline-size;
  overflow: clip;
  position: relative;
  user-select: none;
  width: 100%;
  --explain-size: clamp(13.79px, calc(8.36px + 0.881cqw), 20.7px);
  --action-size: clamp(18.67px, calc(17.07px + 0.259cqw), 20.7px);
  --intro-size: clamp(15.41px, calc(13.54px + 0.304cqw), 17.79px);
  font-size: var(--explain-size);
  line-height: 1.57;
}

.viewport {
  transform-origin: 0 0;
  transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.screen {
  display: block;
  height: auto;
  pointer-events: none;
  width: 100%;
}

.backdrop {
  position: absolute;
  backdrop-filter: blur(1px);
  background: rgba(201, 201, 201, 0.5);
  inset: 0;
}

.spotlight {
  position: absolute;
  border-radius: 8px;
  box-shadow: 0 0 40px 200cqw rgba(0, 0, 0, 0.4);
  pointer-events: none;
  transition:
    left 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    top 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    width 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    height 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.target {
  position: absolute;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  padding: 0;
}

.hotspot {
  position: absolute;
  left: 50%;
  top: 50%;
  height: clamp(26px, 20.5px + 0.893cqw, 33px);
  width: clamp(26px, 20.5px + 0.893cqw, 33px);
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.hotspot::before {
  position: absolute;
  content: "";
  inset: 0;
  border: 3px solid var(--demo-accent);
  border-radius: 9999px;
  animation: 1s ease-out infinite pulsate;
}

.hotspot span {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.35);
  border: 6px solid var(--demo-accent);
  border-radius: 9999px;
  animation: 1s ease-in-out infinite alternate pulseDot;
}

.targetNudged .hotspot::before {
  animation: 0.4s ease-out 3 pulsate, 1s ease-out 1.2s infinite pulsate;
}

.typed {
  position: absolute;
  align-items: center;
  color: #32324d;
  display: flex;
  font-size: 1.1cqw;
  line-height: 1;
  overflow: hidden;
  padding: 0 1.2cqw;
  pointer-events: none;
  white-space: nowrap;
}

.caret {
  animation: 0.8s steps(1) infinite blink;
  background: currentColor;
  display: inline-block;
  height: 1.2em;
  margin-left: 1px;
  width: 1px;
}

.bubble {
  position: absolute;
  animation: 0.2s appear;
  border-radius: 0.5em;
  z-index: 2;
}

.bubble::before {
  position: absolute;
  background: inherit;
  content: "";
  height: 0.6em;
  transform: rotate(45deg);
  width: 0.6em;
}

.bubbleExplain {
  background: #ffffff;
  box-shadow: 0 0.2em 0.9em rgba(0, 0, 0, 0.12);
  color: #000000;
  font-size: var(--explain-size);
  max-width: calc(100% - 16px);
  padding: 0.5em 0.9em 0.7em;
  width: 16em;
}

.bubbleAction {
  background: var(--demo-accent);
  box-shadow: 0 0 0 0.25em rgba(73, 69, 255, 0.2);
  color: #ffffff;
  font-size: var(--action-size);
  max-width: 13.75em;
  padding: 0.5em;
  text-align: center;
}

.bubbleChapter {
  background: var(--demo-accent);
  box-shadow: 0 0.2em 0.9em rgba(0, 0, 0, 0.12);
  color: #ffffff;
  font-size: var(--explain-size);
  max-width: calc(100% - 16px);
  padding: 0.75em 0.65em 0.6em;
  text-align: center;
  width: 16em;
}

.bubble_right { transform: translate(0.9em, -50%); }
.bubble_right::before { left: -0.3em; top: calc(50% - 0.3em); }
.bubble_left { transform: translate(calc(-100% - 0.9em), -50%); }
.bubble_left::before { right: -0.3em; top: calc(50% - 0.3em); }
.bubble_below { transform: translate(-50%, 0.9em); }
.bubble_below::before { left: calc(50% - 0.3em); top: -0.3em; }
.bubble_above { transform: translate(-50%, calc(-100% - 0.9em)); }
.bubble_above::before { bottom: -0.3em; left: calc(50% - 0.3em); }
.bubble_center,
.bubble_inside { left: 50%; top: 50%; transform: translate(-50%, -50%); }
.bubble_center::before,
.bubble_inside::before { display: none; }

.bubbleText { color: inherit; font-size: 0.75em; line-height: 1.57; }
.bubbleFooter { align-items: center; display: flex; gap: 0.25em; margin-top: 0.5em; }
.counter { color: rgba(107, 114, 128, 0.5); flex: 1; font-size: 0.75em; text-align: left; }
.bubbleChapter .counter { color: rgba(255, 255, 255, 0.7); }

.backButton,
.nextButton {
  border: 1px solid transparent;
  border-radius: 0.333em;
  cursor: pointer;
  font: inherit;
  font-size: 0.75em;
  height: 2.03em;
  padding: 0 0.834em;
}

.backButton { background: #ffffff; color: var(--demo-accent); }
.nextButton { background: var(--demo-accent); color: #ffffff; }
.arrowButton {
  align-items: center;
  background: rgba(255, 255, 255, 0.15);
  border: 0;
  border-radius: 6px;
  color: #ffffff;
  cursor: pointer;
  display: inline-flex;
  height: 1.52em;
  justify-content: center;
  width: 1.74em;
}

.card {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  align-items: stretch;
  background: #ffffff;
  border-radius: 0.7em;
  box-shadow: 0 0.2em 0.9em rgba(0, 0, 0, 0.12);
  color: #000000;
  display: flex;
  flex-direction: column;
  font-size: var(--intro-size);
  gap: 1em;
  max-width: calc(100% - 16px);
  padding: 1.5em;
  text-align: center;
  width: 18.75em;
  z-index: 2;
}

.cardText { font-size: 1em; font-weight: 500; line-height: 1.572; margin: 0; }
.startButton {
  align-items: center;
  background: var(--demo-accent);
  border: 0;
  border-radius: 0.7em;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 0.875em;
  font-weight: 500;
  height: 2.52em;
  justify-content: center;
}
.restartButton {
  align-items: center;
  background: none;
  border: 0;
  color: #71717a;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 0.7em;
  gap: 0.4em;
  justify-content: center;
}

.transcript { border-top: 1px solid #eaeae4; font-size: 14px; }
.transcript summary { color: #666687; cursor: pointer; padding: 8px 14px; }
.transcript ol { margin: 0; padding: 0 14px 12px 40px; }
.transcript li { margin: 4px 0; }

@container (max-width: 480px) {
  .bubble {
    bottom: 8px;
    left: 50% !important;
    max-width: none;
    top: auto !important;
    transform: translateX(-50%);
    width: calc(100% - 16px);
  }
  .bubble::before { display: none; }
}

@container demo (max-width: 480px) {
  .dots { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .bubble, .hotspot span, .hotspot::before, .spotlight, .viewport {
    animation: none;
    transition: none;
  }
}

@keyframes pulsate {
  0% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(2); }
}

@keyframes pulseDot {
  0% { transform: scale(0.85); }
  100% { transform: scale(1); }
}

@keyframes blink {
  50% { opacity: 0; }
}

@keyframes appear {
  0% { opacity: 0; }
}
`;

  const readmeMd = `# Interactive Guided Tour Starter Template

Scaffolded by \`scripts/tour-cli.mjs --scaffold\`.

## Files
- \`tour-schema.json\`: Declarative tour manifest following the \`InteractiveDemo\` schema (\`intro\`, \`steps\`, \`outro\`).
- \`InteractiveDemo.blueprint.tsx\`: Self-contained React 18 + TypeScript component implementing the \`-1..N\` state machine, \`computeZoom\` transform math, 5-way bubble placement + edge clamping, simulated typing (\`45ms/char\` + \`350ms\`), outside-click nudge, \`IntersectionObserver\` keyboard navigation, Fullscreen API, and \`<details>\` transcript.
- \`InteractiveDemo.module.css\`: Container-query (\`cqw\`) stylesheet with \`200cqw\` spotlight scrim, concentric hotspot animations, and \`prefers-reduced-motion\` support.

## Quick Start
1. Copy \`InteractiveDemo.blueprint.tsx\` and \`InteractiveDemo.module.css\` into a Vite + React + TypeScript app's \`src/components/\` folder (renaming to \`InteractiveDemo.tsx\`).
2. Add your \`1280x800\` WebP screenshots under \`public/screens/01.webp\`, \`02.webp\`, etc. (or replace \`<img>\` with a coordinate-locked scene component).
3. Validate your manifest at any time:
   \`\`\`bash
   node path/to/scripts/tour-cli.mjs --verify --file tour-schema.json
   \`\`\`
`;

  return {
    'tour-schema.json': `${JSON.stringify(tourSchema, null, 2)}\n`,
    'InteractiveDemo.blueprint.tsx': blueprintTsx,
    'InteractiveDemo.module.css': blueprintCss,
    'README.md': readmeMd,
  };
}

async function runScaffold(targetDir) {
  const resolved = path.resolve(process.cwd(), targetDir);
  await fs.mkdir(resolved, { recursive: true });
  const templates = getScaffoldTemplates();

  for (const [filename, content] of Object.entries(templates)) {
    const dest = path.join(resolved, filename);
    await fs.writeFile(dest, content, 'utf8');
  }

  console.log(`SCAFFOLD COMPLETE: ${resolved}`);
  for (const filename of Object.keys(templates)) {
    console.log(`  - ${path.join(resolved, filename)}`);
  }
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv);
  } catch (err) {
    console.error(`Argument error: ${err.message}`);
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (parsed.mode === 'help') {
    printHelp();
    return;
  }
  if (parsed.mode === 'verify') {
    await runVerify(parsed.file);
    return;
  }
  if (parsed.mode === 'scaffold') {
    await runScaffold(parsed.scaffoldDir);
  }
}

main().catch((err) => {
  console.error(`Unexpected error: ${err.stack || err.message}`);
  process.exitCode = 1;
});
