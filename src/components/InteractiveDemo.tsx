import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Rect, TourDefinition, TourStep } from '../types/tour';
import { StrapiScene } from './StrapiScene';
import styles from './InteractiveDemo.module.css';

interface InteractiveDemoProps {
  tour: TourDefinition;
  defaultDark?: boolean;
}

interface ViewportTransform {
  scale: number;
  x: number;
  y: number;
  rect?: Rect;
}

type BubbleSide = 'right' | 'left' | 'inside' | 'below' | 'above' | 'center';

interface BubblePlacement {
  side: BubbleSide;
  left?: number;
  top?: number;
}

function formatRichText(text: string): React.ReactNode {
  return text.split('\n').map((line, lineIndex) => (
    <React.Fragment key={lineIndex}>
      {lineIndex > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).map((token, tokenIndex) => {
        if (token.startsWith('**') && token.endsWith('**')) {
          return <strong key={tokenIndex}>{token.slice(2, -2)}</strong>;
        }
        if (token.startsWith('*') && token.endsWith('*')) {
          return <em key={tokenIndex}>{token.slice(1, -1)}</em>;
        }
        const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return (
            <a key={tokenIndex} href={linkMatch[2]} target="_blank" rel="noreferrer">
              {linkMatch[1]}
            </a>
          );
        }
        return <React.Fragment key={tokenIndex}>{token}</React.Fragment>;
      })}
    </React.Fragment>
  ));
}

function computeViewport(step: TourStep | null): ViewportTransform {
  const rect = step?.rect;
  if (!rect || !step?.zoom) {
    return { scale: 1, x: 0, y: 0, rect };
  }
  const scale = Math.min(2.5, 70 / rect.w, 70 / rect.h);
  const clampPan = (desired: number, minBound: number) => Math.min(0, Math.max(minBound, desired));
  const x = clampPan(6 - rect.x * scale, 100 - 100 * scale);
  const y = clampPan(6 - rect.y * scale, 100 - 100 * scale);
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

function getBubblePlacement(rect: Rect | undefined, isChapter: boolean): BubblePlacement {
  if (isChapter || !rect) {
    return { side: 'center' };
  }
  const rightSpace = 100 - (rect.x + rect.w);
  const bottomSpace = 100 - (rect.y + rect.h);
  if (rightSpace >= 30) {
    return { side: 'right', left: rect.x + rect.w, top: rect.y + rect.h / 2 };
  }
  if (rect.x >= 30) {
    return { side: 'left', left: rect.x, top: rect.y + rect.h / 2 };
  }
  if (rect.w * rect.h > 2500) {
    return { side: 'inside', left: rect.x + rect.w / 2, top: rect.y + rect.h / 2 };
  }
  if (bottomSpace >= 25) {
    return { side: 'below', left: rect.x + rect.w / 2, top: rect.y + rect.h };
  }
  return { side: 'above', left: rect.x + rect.w / 2, top: rect.y };
}

function extractScreenId(imagePath: string): string {
  const segment = imagePath.split('/').pop() || '01';
  return segment.replace(/_DARK$/i, '');
}

export const InteractiveDemo: React.FC<InteractiveDemoProps> = ({ tour, defaultDark = false }) => {
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [typedValue, setTypedValue] = useState<string | null>(null);
  const [nudgeCount, setNudgeCount] = useState<number>(0);

  const figureRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const isVisibleRef = useRef<boolean>(false);
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const totalSteps = tour.steps.length;
  const currentStep: TourStep | null =
    stepIndex >= 0 && stepIndex < totalSteps ? tour.steps[stepIndex] : null;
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
    (nextIndex: number) => {
      clearTypingTimers();
      setTypedValue(null);
      setNudgeCount(0);
      setStepIndex(Math.max(-1, Math.min(totalSteps, nextIndex)));
    },
    [clearTypingTimers, totalSteps]
  );

  useEffect(() => {
    return () => {
      clearTypingTimers();
    };
  }, [clearTypingTimers]);

  const handleTargetClick = useCallback(() => {
    if (!currentStep) return;
    if (currentStep.type !== 'fill') {
      goToStep(stepIndex + 1);
      return;
    }
    if (typedValue !== null) return;

    const fullValue = currentStep.value ?? '';
    let charCount = 0;
    setTypedValue('');
    clearTypingTimers();

    intervalRef.current = window.setInterval(() => {
      charCount += 1;
      setTypedValue(fullValue.slice(0, charCount));
      if (charCount >= fullValue.length) {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        timeoutRef.current = window.setTimeout(() => {
          goToStep(stepIndex + 1);
        }, 350);
      }
    }, 45);
  }, [clearTypingTimers, currentStep, goToStep, stepIndex, typedValue]);

  useEffect(() => {
    if (
      stepIndex >= 0 &&
      primaryActionRef.current &&
      frameRef.current?.contains(document.activeElement)
    ) {
      primaryActionRef.current.focus({ preventScroll: true });
    }
  }, [stepIndex]);

  useEffect(() => {
    const figureEl = figureRef.current;
    if (!figureEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry) {
          isVisibleRef.current = entry.intersectionRatio >= 0.5;
        }
      },
      { threshold: [0, 0.5, 1] }
    );
    observer.observe(figureEl);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isVisibleRef.current && !document.fullscreenElement) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return;
      }
      if (event.key === 'ArrowRight' && stepIndex < totalSteps) {
        event.preventDefault();
        goToStep(stepIndex + 1);
      } else if (event.key === 'ArrowLeft' && stepIndex > -1) {
        event.preventDefault();
        goToStep(stepIndex - 1);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [goToStep, stepIndex, totalSteps]);

  useEffect(() => {
    const clampBubble = () => {
      const bubbleEl = bubbleRef.current;
      const frameEl = frameRef.current;
      if (!bubbleEl || !frameEl) return;
      bubbleEl.style.translate = '';
      const bubbleRect = bubbleEl.getBoundingClientRect();
      const frameRect = frameEl.getBoundingClientRect();
      const dx =
        Math.max(0, frameRect.left + 8 - bubbleRect.left) -
        Math.max(0, bubbleRect.right - (frameRect.right - 8));
      const dy =
        Math.max(0, frameRect.top + 8 - bubbleRect.top) -
        Math.max(0, bubbleRect.bottom - (frameRect.bottom - 8));
      if (dx || dy) {
        bubbleEl.style.translate = `${dx}px ${dy}px`;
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

  const currentImagePath = isIntro
    ? tour.intro.image
    : isOutro
      ? tour.outro.image
      : (currentStep?.image ?? tour.intro.image);
  const currentScreenId = extractScreenId(currentImagePath);

  const viewport = computeViewport(currentStep);
  const overlayRect = viewport.rect;
  const isActionStep = Boolean(
    currentStep && (currentStep.type === 'click' || currentStep.type === 'fill')
  );
  const isChapterStep = currentStep?.type === 'chapter';
  const placement = getBubblePlacement(overlayRect, Boolean(isChapterStep));

  const overlayStyle = overlayRect
    ? {
        left: `${overlayRect.x}%`,
        top: `${overlayRect.y}%`,
        width: `${overlayRect.w}%`,
        height: `${overlayRect.h}%`,
      }
    : undefined;

  const counterNode = (
    <span className={styles.counter}>
      {stepIndex + 1}/{totalSteps + 1}
    </span>
  );

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void figureRef.current?.requestFullscreen?.();
    }
  };

  return (
    <figure
      ref={figureRef}
      className={styles.demo}
      data-theme={defaultDark ? 'dark' : 'light'}
      data-step-index={stepIndex}
      data-step-type={isIntro ? 'intro' : isOutro ? 'outro' : currentStep?.type}
      data-screen-id={currentScreenId}
      aria-label={tour.title}
    >
      <div className={styles.chrome}>
        <div className={styles.chromeSide}>
          <span className={styles.dots} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <button
            type="button"
            className={styles.chromeButton}
            onClick={() => goToStep(stepIndex - 1)}
            disabled={isIntro}
            aria-label="Previous step"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8H3m4-4L3 8l4 4" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.chromeButton}
            onClick={() => goToStep(stepIndex + 1)}
            disabled={isOutro}
            aria-label="Next step"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.chromeButton}
            onClick={() => goToStep(-1)}
            disabled={isIntro}
            aria-label="Restart"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" />
            </svg>
          </button>
        </div>

        <span className={styles.address}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="6.4" />
            <path d="M1.6 8h12.8M8 1.6c-2.3 2.3-2.3 10.5 0 12.8m0-12.8c2.3 2.3 2.3 10.5 0 12.8" />
          </svg>
          <span className={styles.addressText}>{tour.title}</span>
        </span>

        <div className={`${styles.chromeSide} ${styles.chromeSideEnd}`}>
          <button
            type="button"
            className={styles.chromeButton}
            onClick={toggleFullscreen}
            aria-label="Toggle full screen"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M9.5 2.5h4v4m0-4L9 7M6.5 13.5h-4v-4m0 4L7 9" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={frameRef}
        className={styles.frame}
        onClick={(event) => {
          const targetNode = event.target as HTMLElement;
          if (!isActionStep || targetNode.closest('button') || bubbleRef.current?.contains(targetNode)) {
            return;
          }
          setNudgeCount((count) => count + 1);
        }}
      >
        <div
          className={styles.viewport}
          style={{ transform: `translate(${viewport.x}%, ${viewport.y}%) scale(${viewport.scale})` }}
        >
          <StrapiScene screenId={currentScreenId} />
        </div>

        {(isIntro || isOutro) && <div className={styles.backdrop} aria-hidden="true" />}

        {currentStep?.type === 'explain' && overlayStyle && (
          <div className={styles.spotlight} style={overlayStyle} aria-hidden="true" />
        )}

        {isActionStep && currentStep && overlayStyle && (
          <>
            {typedValue !== null && (
              <div className={styles.typed} style={overlayStyle} aria-hidden="true">
                {typedValue}
                <span className={styles.caret} />
              </div>
            )}
            <button
              key={`${stepIndex}-${nudgeCount}`}
              type="button"
              ref={primaryActionRef}
              className={`${styles.target} ${nudgeCount > 0 ? styles.targetNudged : ''}`}
              style={overlayStyle}
              onClick={handleTargetClick}
              aria-label={currentStep.text.replace(/[*[\]]|\(.*?\)/g, '')}
            >
              <span className={styles.hotspot} aria-hidden="true">
                <span />
              </span>
            </button>
          </>
        )}

        {currentStep && (
          <div
            key={stepIndex}
            ref={bubbleRef}
            className={`${styles.bubble} ${
              isActionStep
                ? styles.bubbleAction
                : isChapterStep
                  ? styles.bubbleChapter
                  : styles.bubbleExplain
            } ${styles[`bubble_${placement.side}`]}`}
            style={
              placement.left === undefined
                ? undefined
                : { left: `${placement.left}%`, top: `${placement.top}%` }
            }
            role="status"
          >
            <div className={styles.bubbleText}>{formatRichText(currentStep.text)}</div>

            {currentStep.type === 'explain' && (
              <div className={styles.bubbleFooter}>
                {counterNode}
                <button
                  type="button"
                  className={styles.backButton}
                  onClick={() => goToStep(stepIndex - 1)}
                >
                  Back
                </button>
                <button
                  type="button"
                  ref={primaryActionRef}
                  className={styles.nextButton}
                  onClick={() => goToStep(stepIndex + 1)}
                >
                  Next
                </button>
              </div>
            )}

            {isChapterStep && (
              <div className={styles.bubbleFooter}>
                {counterNode}
                <button
                  type="button"
                  className={styles.arrowButton}
                  onClick={() => goToStep(stepIndex - 1)}
                  aria-label="Back"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M13 8H3m4-4L3 8l4 4" />
                  </svg>
                </button>
                <button
                  type="button"
                  ref={primaryActionRef}
                  className={styles.arrowButton}
                  onClick={() => goToStep(stepIndex + 1)}
                  aria-label="Next"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}

        {isIntro && (
          <div className={styles.card}>
            <p className={styles.cardText}>{formatRichText(tour.intro.text)}</p>
            <button
              type="button"
              className={styles.startButton}
              onClick={() => goToStep(0)}
            >
              {tour.intro.button}
            </button>
          </div>
        )}

        {isOutro && (
          <div className={styles.card}>
            <p className={styles.cardText}>{formatRichText(tour.outro.text)}</p>
            <button
              type="button"
              className={styles.restartButton}
              onClick={() => goToStep(-1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" />
              </svg>
              Restart
            </button>
          </div>
        )}
      </div>

      <details className={styles.transcript}>
        <summary>Read the steps as text</summary>
        <ol>
          {tour.steps.map((step, index) => (
            <li key={index}>
              {formatRichText(step.text)}
              {step.type === 'fill' && <> (type “{step.value}”)</>}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  );
};
