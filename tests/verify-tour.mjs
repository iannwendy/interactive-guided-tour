#!/usr/bin/env node
import { chromium } from 'playwright';
import net from 'node:net';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const EXPECTED_STEPS = [
  { index: 0, type: 'explain', screen: '01', zoom: false },
  { index: 1, type: 'explain', screen: '01', zoom: true },
  { index: 2, type: 'explain', screen: '01', zoom: false },
  { index: 3, type: 'explain', screen: '01', zoom: false },
  { index: 4, type: 'explain', screen: '01', zoom: false },
  { index: 5, type: 'explain', screen: '01', zoom: false },
  { index: 6, type: 'explain', screen: '01', zoom: false },
  { index: 7, type: 'explain', screen: '01', zoom: false },
  { index: 8, type: 'chapter', screen: '01', zoom: false },
  { index: 9, type: 'click', screen: '02', zoom: false },
  { index: 10, type: 'fill', screen: '03', value: 'Simple article', zoom: false },
  { index: 11, type: 'click', screen: '04', zoom: false },
  { index: 12, type: 'click', screen: '05', zoom: false },
  { index: 13, type: 'click', screen: '06', zoom: false },
  { index: 14, type: 'explain', screen: '07', zoom: false },
  { index: 15, type: 'click', screen: '07', zoom: false },
  { index: 16, type: 'click', screen: '08', zoom: false },
  { index: 17, type: 'click', screen: '09', zoom: false },
  { index: 18, type: 'fill', screen: '10', value: 'title', zoom: false },
  { index: 19, type: 'click', screen: '11', zoom: false },
  { index: 20, type: 'click', screen: '12', zoom: false },
  { index: 21, type: 'click', screen: '13', zoom: false },
  { index: 22, type: 'click', screen: '14', zoom: false },
  { index: 23, type: 'fill', screen: '15', value: 'body', zoom: false },
  { index: 24, type: 'click', screen: '16', zoom: false },
  { index: 25, type: 'click', screen: '17', zoom: false },
  { index: 26, type: 'fill', screen: '18', value: 'cover', zoom: false },
  { index: 27, type: 'click', screen: '19', zoom: false },
  { index: 28, type: 'click', screen: '20', zoom: false },
  { index: 29, type: 'explain', screen: '21', zoom: false },
  { index: 30, type: 'click', screen: '21', zoom: false },
  { index: 31, type: 'click', screen: '22', zoom: false },
  { index: 32, type: 'click', screen: '23', zoom: false },
  { index: 33, type: 'click', screen: '24', zoom: false },
  { index: 34, type: 'explain', screen: '25', zoom: false },
  { index: 35, type: 'explain', screen: '25', zoom: false },
  { index: 36, type: 'click', screen: '25', zoom: false },
  { index: 37, type: 'click', screen: '26', zoom: false },
  { index: 38, type: 'chapter', screen: '22', zoom: false }
];

function parseArgs(argv) {
  const args = { url: null, screenshots: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--url' && argv[i + 1]) {
      args.url = argv[++i];
    } else if (argv[i] === '--screenshots' && argv[i + 1]) {
      args.screenshots = path.resolve(argv[++i]);
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node tests/verify-tour.mjs [--url <url>] [--screenshots <dir>]');
      process.exit(0);
    } else {
      throw new Error(`Unknown or incomplete argument: ${argv[i]}`);
    }
  }
  return args;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to bind ephemeral port')));
        return;
      }
      const { port } = addr;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function waitForHttp200(url, child, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) {
      throw new Error(`Preview server exited prematurely with code ${child.exitCode}`);
    }
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        return;
      }
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${url}: ${lastError?.message ?? 'unknown error'}`);
}

async function waitForStep(figure, expectedIndex, expectedType, expectedScreen, timeoutMs = 4000) {
  const selector = `figure[aria-label="Content-type Builder Overview"][data-step-index="${expectedIndex}"]`;
  await figure.page().waitForSelector(selector, { timeout: timeoutMs });
  const actualType = await figure.getAttribute('data-step-type');
  const actualScreen = await figure.getAttribute('data-screen-id');
  assert(
    actualType === expectedType,
    `Step ${expectedIndex}: expected data-step-type="${expectedType}", got "${actualType}"`
  );
  assert(
    actualScreen === expectedScreen,
    `Step ${expectedIndex}: expected data-screen-id="${expectedScreen}", got "${actualScreen}"`
  );
}

function getHotspotButton(figure) {
  return figure.locator(
    'button:not([aria-label="Previous step"]):not([aria-label="Next step"]):not([aria-label="Restart"]):not([aria-label="Toggle full screen"])'
  );
}

async function assertBubbleInsideFrame(figure, stepLabel) {
  const result = await figure.evaluate((fig) => {
    const bubble = fig.querySelector('[role="status"]');
    if (!bubble) return { ok: false, reason: 'Missing [role="status"] bubble' };

    // Locate the interactive frame containing the bubble (the parent of [role="status"],
    // or fallback to the child element with ~1.6 aspect ratio).
    const frame = bubble.parentElement;
    if (!frame) return { ok: false, reason: 'Bubble has no parent frame' };

    const frameRect = frame.getBoundingClientRect();
    const bubbleRect = bubble.getBoundingClientRect();
    const tol = 2; // subpixel tolerance

    const inside =
      bubbleRect.width > 0 &&
      bubbleRect.height > 0 &&
      bubbleRect.left >= frameRect.left - tol &&
      bubbleRect.top >= frameRect.top - tol &&
      bubbleRect.right <= frameRect.right + tol &&
      bubbleRect.bottom <= frameRect.bottom + tol;

    return {
      ok: inside,
      frameRect: {
        left: frameRect.left,
        top: frameRect.top,
        right: frameRect.right,
        bottom: frameRect.bottom,
        width: frameRect.width,
        height: frameRect.height
      },
      bubbleRect: {
        left: bubbleRect.left,
        top: bubbleRect.top,
        right: bubbleRect.right,
        bottom: bubbleRect.bottom,
        width: bubbleRect.width,
        height: bubbleRect.height
      }
    };
  });

  assert(
    result.ok,
    `${stepLabel}: bubble outside frame bounds: ${JSON.stringify(result)}`
  );
  return result.frameRect;
}

async function capture(target, screenshotsDir, filename) {
  if (!screenshotsDir) return;
  await target.screenshot({ path: path.join(screenshotsDir, filename) });
  console.log(`  [screenshot] ${filename}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.screenshots) {
    fs.mkdirSync(args.screenshots, { recursive: true });
  }

  let serverChild = null;
  let serverLogs = '';
  let baseUrl = args.url;

  if (!baseUrl) {
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}/`;
    console.log(`Starting vite preview on ${baseUrl}`);
    serverChild = spawn(
      'npx',
      ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
      {
        cwd: PROJECT_ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env }
      }
    );
    serverChild.stdout.on('data', (chunk) => {
      serverLogs += chunk.toString();
    });
    serverChild.stderr.on('data', (chunk) => {
      serverLogs += chunk.toString();
    });
  }

  let browser = null;
  let failed = false;
  const consoleErrors = [];
  const pageErrors = [];

  try {
    if (serverChild) {
      await waitForHttp200(baseUrl, serverChild, 25000);
    }

    browser = await chromium.launch({
      headless: true,
      args: ['--disable-features=Translate,OmniboxEverywhere']
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 }
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err?.stack || err?.message || String(err));
    });

    console.log(`Navigating to ${baseUrl}`);
    await page.goto(baseUrl, { waitUntil: 'networkidle' });

    // 1. Verify Initial State
    console.log('Verifying initial state...');
    const heading = page.getByRole('heading', { name: 'Overview' });
    await heading.waitFor({ state: 'visible', timeout: 10000 });

    const figure = page.locator('figure[aria-label="Content-type Builder Overview"]');
    await figure.waitFor({ state: 'visible', timeout: 10000 });

    const initIndex = await figure.getAttribute('data-step-index');
    assert(initIndex === '-1', `Expected initial data-step-index="-1", got "${initIndex}"`);

    const addressPill = figure.getByText('Content-type Builder Overview');
    assert(await addressPill.isVisible(), 'Expected address pill "Content-type Builder Overview" to be visible');

    const prevChromeBtn = figure.locator('button[aria-label="Previous step"]');
    const nextChromeBtn = figure.locator('button[aria-label="Next step"]');
    const restartChromeBtn = figure.locator('button[aria-label="Restart"]');
    const fullscreenBtn = figure.locator('button[aria-label="Toggle full screen"]');

    assert(await prevChromeBtn.isDisabled(), 'Expected "Previous step" chrome button to be disabled initially');
    assert(await restartChromeBtn.isDisabled(), 'Expected "Restart" chrome button to be disabled initially');
    assert(await nextChromeBtn.isEnabled(), 'Expected "Next step" chrome button to be enabled initially');
    assert(await fullscreenBtn.isVisible(), 'Expected "Toggle full screen" button to be visible');

    const welcomeText = figure.getByText('Welcome to the guided tour of the Content-type Builder!');
    assert(await welcomeText.isVisible(), 'Expected welcome card text to be visible');

    const startBtn = figure.getByRole('button', { name: /Let's start/ });
    assert(await startBtn.isVisible(), 'Expected "Let\'s start 🚀" button to be visible');

    const detailsInsideFigure = (await figure.locator('details').count()) > 0;
    const details = detailsInsideFigure
      ? figure.locator('details')
      : page.locator('details', { hasText: 'Read the steps as text' });
    const summary = details.locator('summary', { hasText: 'Read the steps as text' });
    assert(await summary.isVisible(), 'Expected "Read the steps as text" summary to be visible');
    assert((await details.getAttribute('open')) === null, 'Expected transcript <details> to be collapsed initially');

    const widgetShotTarget = detailsInsideFigure ? figure : figure.locator('..');
    await capture(widgetShotTarget, args.screenshots, '00_initial.png');

    // 2. Verify Transcript Toggle
    console.log('Verifying transcript toggle...');
    await summary.click();
    assert((await details.getAttribute('open')) !== null, 'Expected transcript <details> to open after clicking summary');
    const transcriptItems = details.locator('ol > li');
    const liCount = await transcriptItems.count();
    assert(liCount === 39, `Expected 39 transcript <li> items, got ${liCount}`);

    const transcriptText = await details.locator('ol').innerText();
    for (const fillVal of ['Simple article', 'title', 'body', 'cover']) {
      assert(
        transcriptText.includes(`(type “${fillVal}”)`) || transcriptText.includes(`(type "${fillVal}")`),
        `Expected transcript to include fill notation for "${fillVal}"`
      );
    }
    await capture(widgetShotTarget, args.screenshots, '00_transcript_expanded.png');

    await summary.click();
    assert((await details.getAttribute('open')) === null, 'Expected transcript <details> to collapse after clicking summary again');

    // 3. Full 39-Step Traversal
    console.log('Starting full 39-step traversal...');
    await startBtn.click();

    // Step 1 (index 0): explain
    await waitForStep(figure, 0, 'explain', '01');
    const bubble = figure.locator('[role="status"]');
    await bubble.waitFor({ state: 'visible' });
    assert((await bubble.innerText()).includes('1/40'), 'Expected Step 1 counter "1/40"');
    const step1FrameRect = await assertBubbleInsideFrame(figure, 'Step 1');
    const frameAspect = step1FrameRect.width / step1FrameRect.height;
    assert(
      Math.abs(frameAspect - 1.6) < 0.08,
      `Expected frame aspect ratio ~1.6 (1280/800), got ${frameAspect.toFixed(3)}`
    );
    await capture(figure, args.screenshots, '01_explain_nav.png');

    // Step 2 (index 1): explain + zoom
    await bubble.getByRole('button', { name: 'Next' }).click();
    await waitForStep(figure, 1, 'explain', '01');
    assert((await bubble.innerText()).includes('2/40'), 'Expected Step 2 counter "2/40"');

    // Wait for 0.5s CSS zoom transition to finish
    await page.waitForTimeout(600);
    const zoomCheck = await figure.evaluate((fig) => {
      const candidates = Array.from(fig.querySelectorAll('*'));
      const viewport = candidates.find((el) => {
        const inlineT = el.style?.transform || '';
        return inlineT.includes('scale(');
      });
      if (!viewport) return { found: false };
      const computed = getComputedStyle(viewport).transform;
      return {
        found: true,
        inlineTransform: viewport.style.transform,
        computedTransform: computed
      };
    });
    assert(zoomCheck.found, 'Expected .viewport element with inline scale() transform on Step 2');
    assert(
      zoomCheck.inlineTransform.includes('scale(2.5)'),
      `Expected Step 2 inline transform to contain scale(2.5), got "${zoomCheck.inlineTransform}"`
    );
    const matrixMatch = zoomCheck.computedTransform.match(/^matrix\(([^)]+)\)$/);
    assert(matrixMatch, `Expected computed matrix transform on Step 2, got "${zoomCheck.computedTransform}"`);
    const parts = matrixMatch[1].split(',').map((s) => Number(s.trim()));
    assert(Math.abs(parts[0] - 2.5) < 0.02 && Math.abs(parts[3] - 2.5) < 0.02, `Expected scale 2.5 in matrix, got ${zoomCheck.computedTransform}`);
    assert(parts[4] < -1 && parts[5] < -1, `Expected negative translation in matrix, got ${zoomCheck.computedTransform}`);
    await assertBubbleInsideFrame(figure, 'Step 2');
    await capture(figure, args.screenshots, '02_explain_zoom.png');

    // Back -> Step 1, Next -> Step 2
    await bubble.getByRole('button', { name: 'Back' }).click();
    await waitForStep(figure, 0, 'explain', '01');
    await bubble.getByRole('button', { name: 'Next' }).click();
    await waitForStep(figure, 1, 'explain', '01');
    await page.waitForTimeout(550);

    // Advance Steps 3..8 (indices 2..7)
    for (let idx = 2; idx <= 7; idx++) {
      await bubble.getByRole('button', { name: 'Next' }).click();
      await waitForStep(figure, idx, 'explain', '01');
      assert(
        (await bubble.innerText()).includes(`${idx + 1}/40`),
        `Expected Step ${idx + 1} counter "${idx + 1}/40"`
      );
      await assertBubbleInsideFrame(figure, `Step ${idx + 1}`);
    }

    // Step 9 (index 8): chapter
    await bubble.getByRole('button', { name: 'Next' }).click();
    await waitForStep(figure, 8, 'chapter', '01');
    const step9Text = await bubble.innerText();
    assert(step9Text.includes('9/40'), 'Expected Step 9 counter "9/40"');
    assert(step9Text.includes("Let's create a simple content-type together!"), 'Expected Step 9 chapter text');
    assert(await bubble.getByRole('button', { name: 'Back' }).isVisible(), 'Expected Back arrow button on chapter');
    assert(await bubble.getByRole('button', { name: 'Next' }).isVisible(), 'Expected Next arrow button on chapter');
    await assertBubbleInsideFrame(figure, 'Step 9');
    await page.waitForTimeout(250);
    await capture(figure, args.screenshots, '09_chapter.png');

    // Step 10 (index 9): click + background nudge test
    await bubble.getByRole('button', { name: 'Next' }).click();
    await waitForStep(figure, 9, 'click', '02');
    assert((await bubble.locator('button').count()) === 0, 'Expected click action bubble to have no footer buttons');
    await assertBubbleInsideFrame(figure, 'Step 10');

    const step10Hotspot = getHotspotButton(figure);
    assert((await step10Hotspot.count()) === 1, 'Expected exactly 1 hotspot target button on Step 10');
    await step10Hotspot.waitFor({ state: 'visible' });
    await page.waitForTimeout(250);
    await capture(figure, args.screenshots, '10_click.png');

    // Click empty background area of frame (away from bubble & hotspot) and verify nudge without advancing
    const safeClickPt = await figure.evaluate((fig) => {
      const bubbleEl = fig.querySelector('[role="status"]');
      const frameEl = bubbleEl.parentElement;
      const frameRect = frameEl.getBoundingClientRect();
      const bubbleRect = bubbleEl.getBoundingClientRect();
      const buttons = Array.from(frameEl.querySelectorAll('button')).map((b) => b.getBoundingClientRect());

      const candidates = [
        [frameRect.right - 20, frameRect.bottom - 20],
        [frameRect.left + 20, frameRect.bottom - 20],
        [frameRect.right - 20, frameRect.top + 20],
        [frameRect.left + frameRect.width * 0.5, frameRect.bottom - 16]
      ];
      const overlaps = (x, y, r) => x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
      for (const [x, y] of candidates) {
        if (!overlaps(x, y, bubbleRect) && !buttons.some((r) => overlaps(x, y, r))) {
          return { x, y };
        }
      }
      return null;
    });
    assert(safeClickPt !== null, 'Could not find safe empty background coordinate inside frame on Step 10');
    await page.mouse.click(safeClickPt.x, safeClickPt.y);
    await page.waitForTimeout(100);
    assert((await figure.getAttribute('data-step-index')) === '9', 'Background click must not advance Step 10');
    const nudgedDetected = await step10Hotspot.evaluate((btn) => {
      const hasNudgeClass = (el) => typeof el.className === 'string' && /nudg/i.test(el.className);
      if (hasNudgeClass(btn)) return true;
      return Array.from(btn.querySelectorAll('*')).some(hasNudgeClass);
    });
    const hotspotClassAfterNudge = (await step10Hotspot.getAttribute('class')) || '';
    assert(
      nudgedDetected,
      `Expected hotspot (or descendant) class to reflect nudge on background click, got "${hotspotClassAfterNudge}"`
    );

    // Click hotspot to advance to Step 11
    await step10Hotspot.click();

    // Step 11 (index 10): fill "Simple article"
    await waitForStep(figure, 10, 'fill', '03');
    assert((await bubble.locator('button').count()) === 0, 'Expected fill action bubble to have no footer buttons');
    await assertBubbleInsideFrame(figure, 'Step 11');
    const step11Hotspot = getHotspotButton(figure);

    // Regression check: Step 11 modal must have only a single "Display name" input box aligned with hotspot (no stacked duplicate)
    const step11ModalCheck = await figure.evaluate((fig) => {
      const bubbleEl = fig.querySelector('[role="status"]');
      const frameEl = bubbleEl?.parentElement || fig;
      const scene = frameEl.querySelector('div[aria-hidden="true"]');
      if (!scene) return { ok: false, reason: 'Missing div[aria-hidden="true"] scene' };
      const frameRect = frameEl.getBoundingClientRect();
      const targetBtn = Array.from(fig.querySelectorAll('button')).find(
        (b) => !['Previous step', 'Next step', 'Restart', 'Toggle full screen'].includes(b.getAttribute('aria-label') || '')
      );
      const targetRect = targetBtn?.getBoundingClientRect();

      const allEls = Array.from(scene.querySelectorAll('*'));
      const displayNameLabels = allEls.filter((el) => el.childElementCount === 0 && el.textContent?.trim() === 'Display name');
      const folderLabels = allEls.filter(
        (el) => el.childElementCount === 0 && el.textContent?.trim().startsWith('Select a folder')
      );
      if (displayNameLabels.length !== 1 || folderLabels.length === 0) {
        return {
          ok: false,
          reason: `Unexpected label counts: displayName=${displayNameLabels.length}, folder=${folderLabels.length}`
        };
      }
      const labelRect = displayNameLabels[0].getBoundingClientRect();
      const folderRect = folderLabels[0].getBoundingClientRect();

      const inputBoxes = allEls.filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < frameRect.width * 0.15 || r.height < 12 || r.height > frameRect.height * 0.1) return false;
        if (r.top < labelRect.bottom - 2 || r.bottom > folderRect.top + 4) return false;
        if (r.right > frameRect.left + frameRect.width * 0.54) return false;
        const cs = getComputedStyle(el);
        const hasBorder =
          parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' &&
          parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none';
        return hasBorder;
      });

      const aligned =
        inputBoxes.length === 1 &&
        targetRect &&
        Math.abs(inputBoxes[0].getBoundingClientRect().top - targetRect.top) < 12 &&
        Math.abs(inputBoxes[0].getBoundingClientRect().bottom - targetRect.bottom) < 12;

      return {
        ok: inputBoxes.length === 1 && Boolean(aligned),
        inputBoxCount: inputBoxes.length,
        aligned,
        boxRects: inputBoxes.map((b) => {
          const r = b.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, width: r.width, height: r.height };
        }),
        targetRect: targetRect ? { top: targetRect.top, bottom: targetRect.bottom, left: targetRect.left, width: targetRect.width, height: targetRect.height } : null
      };
    });
    assert(
      step11ModalCheck.ok,
      `Step 11 Display name input regression failed (expected 1 aligned input box): ${JSON.stringify(step11ModalCheck)}`
    );

    await step11Hotspot.click();

    // Capture mid-typing (~220ms after click)
    await page.waitForTimeout(220);
    const currentIndexDuringTyping = await figure.getAttribute('data-step-index');
    assert(currentIndexDuringTyping === '10', `Expected Step 11 still typing at 220ms, got index ${currentIndexDuringTyping}`);
    const frameTextDuringTyping = await figure.evaluate((fig) => {
      const b = fig.querySelector('[role="status"]');
      return b?.parentElement?.innerText || '';
    });
    assert(
      frameTextDuringTyping.includes('Simpl'),
      `Expected mid-typing text starting with "Simpl" inside frame, got: ${JSON.stringify(frameTextDuringTyping)}`
    );
    await capture(figure, args.screenshots, '11_fill_typing.png');

    // Wait for auto-advance to Step 12
    await waitForStep(figure, 11, 'click', '04', 4000);

    // Traverse remaining Steps 12..39 (indices 11..38)
    for (let i = 11; i < EXPECTED_STEPS.length; i++) {
      const step = EXPECTED_STEPS[i];
      await waitForStep(figure, step.index, step.type, step.screen, 4000);
      await assertBubbleInsideFrame(figure, `Step ${step.index + 1}`);

      if (step.index === 13) {
        // Regression check: Step 14 (screen 06) modal must visually render only a single "Continue" label/button
        const continueCount = await figure.evaluate((fig) => {
          const frameEl = fig.querySelector('[role="status"]')?.parentElement || fig;
          const scene = frameEl.querySelector('div[aria-hidden="true"]');
          if (!scene) return -1;
          return Array.from(scene.querySelectorAll('*')).filter((el) => {
            if (el.childElementCount !== 0 || el.textContent?.trim() !== 'Continue') return false;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return (
              parseFloat(cs.opacity) > 0 &&
              cs.visibility !== 'hidden' &&
              cs.display !== 'none' &&
              r.width > 0 &&
              r.height > 0
            );
          }).length;
        });
        assert(continueCount === 1, `Step 14: expected exactly 1 visible "Continue" button/label in scene, got ${continueCount}`);
      }

      if (step.type === 'explain' || step.type === 'chapter') {
        assert(
          (await bubble.innerText()).includes(`${step.index + 1}/40`),
          `Expected Step ${step.index + 1} counter "${step.index + 1}/40"`
        );
        await bubble.getByRole('button', { name: 'Next' }).click();
      } else if (step.type === 'click') {
        assert((await bubble.locator('button').count()) === 0, `Step ${step.index + 1}: action bubble must have no buttons`);
        const hotspot = getHotspotButton(figure);
        assert((await hotspot.count()) === 1, `Step ${step.index + 1}: expected 1 hotspot button`);
        await hotspot.click();
      } else if (step.type === 'fill') {
        assert((await bubble.locator('button').count()) === 0, `Step ${step.index + 1}: fill bubble must have no buttons`);
        const hotspot = getHotspotButton(figure);
        assert((await hotspot.count()) === 1, `Step ${step.index + 1}: expected 1 hotspot button`);
        await hotspot.click();
        await page.waitForTimeout(120);
        const typingText = await figure.evaluate((fig) => fig.querySelector('[role="status"]')?.parentElement?.innerText || '');
        assert(
          typingText.includes(step.value.slice(0, 2)),
          `Step ${step.index + 1}: expected typed prefix "${step.value.slice(0, 2)}" in frame, got ${JSON.stringify(typingText)}`
        );
        await waitForStep(figure, step.index + 1, EXPECTED_STEPS[i + 1].type, EXPECTED_STEPS[i + 1].screen, 4000);
      }
    }

    // 4. Verify Outro (index 39)
    console.log('Verifying Outro state...');
    await page.waitForSelector('figure[aria-label="Content-type Builder Overview"][data-step-index="39"]', {
      timeout: 4000
    });
    assert((await figure.getAttribute('data-screen-id')) === '22', 'Expected Outro data-screen-id="22"');
    const outroText = figure.getByText('Thank you for following this guided tour!');
    assert(await outroText.isVisible(), 'Expected Outro message to be visible');
    const outroRestartBtn = figure.locator('button', { hasText: 'Restart' });
    assert(await outroRestartBtn.isVisible(), 'Expected Outro Restart button to be visible');
    assert(await nextChromeBtn.isDisabled(), 'Expected "Next step" chrome button to be disabled on Outro');
    assert(await prevChromeBtn.isEnabled(), 'Expected "Previous step" chrome button to be enabled on Outro');
    assert(await restartChromeBtn.isEnabled(), 'Expected "Restart" chrome button to be enabled on Outro');
    await capture(figure, args.screenshots, '40_outro.png');

    // 5. Verify Outro Restart, Keyboard Arrow Navigation & Chrome Restart
    console.log('Verifying Restart and keyboard navigation...');
    await outroRestartBtn.click();
    await page.waitForSelector('figure[aria-label="Content-type Builder Overview"][data-step-index="-1"]', {
      timeout: 3000
    });
    assert(await welcomeText.isVisible(), 'Expected welcome card after Outro Restart');

    await figure.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);

    await page.keyboard.press('ArrowRight');
    await waitForStep(figure, 0, 'explain', '01');
    await page.keyboard.press('ArrowRight');
    await waitForStep(figure, 1, 'explain', '01');
    await page.keyboard.press('ArrowLeft');
    await waitForStep(figure, 0, 'explain', '01');

    await restartChromeBtn.click();
    await page.waitForSelector('figure[aria-label="Content-type Builder Overview"][data-step-index="-1"]', {
      timeout: 3000
    });
    assert(await prevChromeBtn.isDisabled(), 'Expected "Previous step" disabled after Chrome Restart');
    assert(await restartChromeBtn.isDisabled(), 'Expected "Restart" disabled after Chrome Restart');

    // 6. Verify Asset & Layout Integrity
    console.log('Verifying asset & layout integrity...');
    const layoutReport = await page.evaluate(() => {
      const imgs = Array.from(document.images);
      const brokenImages = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));

      const fig = document.querySelector('figure[aria-label="Content-type Builder Overview"]');
      const figRect = fig ? fig.getBoundingClientRect() : null;
      return {
        imageCount: imgs.length,
        brokenImages,
        figRect: figRect ? { width: figRect.width, height: figRect.height } : null
      };
    });

    assert(layoutReport.brokenImages.length === 0, `Broken images found: ${JSON.stringify(layoutReport.brokenImages)}`);
    assert(
      layoutReport.figRect && layoutReport.figRect.width > 300 && layoutReport.figRect.height > 200,
      `Unexpected <figure> dimensions: ${JSON.stringify(layoutReport.figRect)}`
    );

    // 7. Regression check: Narrow mobile (320x568) chrome hit-target & no overlap
    console.log('Verifying narrow mobile (320x568) chrome hit-targets...');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(150);
    await figure.scrollIntoViewIfNeeded();

    const mobileChromeCheck = await figure.evaluate((fig) => {
      const labels = ['Previous step', 'Next step', 'Restart', 'Toggle full screen'];
      const results = [];
      for (const label of labels) {
        const btn = fig.querySelector(`button[aria-label="${label}"]`);
        if (!btn) {
          results.push({ label, found: false });
          continue;
        }
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        results.push({
          label,
          found: true,
          width: rect.width,
          height: rect.height,
          hitMatchesButton: Boolean(hit && (hit === btn || btn.contains(hit))),
          hitTag: hit ? `${hit.tagName}.${hit.className}` : null
        });
      }
      return results;
    });

    for (const item of mobileChromeCheck) {
      assert(item.found, `320x568 check: missing chrome button "${item.label}"`);
      assert(
        item.width >= 24 && item.height >= 24,
        `320x568 check: button "${item.label}" too small (${item.width}x${item.height}, expected >= 24x24)`
      );
      assert(
        item.hitMatchesButton,
        `320x568 check: button "${item.label}" center obscured by ${item.hitTag}`
      );
    }

    await nextChromeBtn.click({ timeout: 5000 });
    await waitForStep(figure, 0, 'explain', '01');
    await page.setViewportSize({ width: 1280, height: 900 });

    // 8. Assert zero console/page errors
    assert(consoleErrors.length === 0, `Console errors observed:\n${consoleErrors.join('\n')}`);
    assert(pageErrors.length === 0, `Uncaught page errors observed:\n${pageErrors.join('\n')}`);

    console.log('PASS: All 39 steps, intro, outro, transcript, zoom, nudge, fill typing, keyboard, restart, layout, and 0-error checks succeeded.');
  } catch (err) {
    failed = true;
    throw err;
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    if (serverChild && serverChild.exitCode === null) {
      serverChild.kill('SIGTERM');
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          if (serverChild.exitCode === null) {
            serverChild.kill('SIGKILL');
          }
          resolve();
        }, 2000);
        serverChild.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    if (failed && serverLogs) {
      console.error('Preview server logs:\n' + serverLogs);
    }
  }
}

main().catch((err) => {
  console.error('FAIL:', err?.stack || err?.message || err);
  process.exit(1);
});
