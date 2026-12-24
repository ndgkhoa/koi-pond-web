import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const pond = (page: Page) => page.locator('[data-koi-pond]');

const glyphPixelSum = (page: Page) =>
  page.locator('canvas[data-layer="glyphs"]').evaluate((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement)) return 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (let i = 3; i < data.length; i += 64) sum += data[i] ?? 0;
    return sum;
  });

test.describe('koi pond', () => {
  test('renders the animated pond without runtime errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    await expect(page).toHaveTitle('Koi Pond');
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
    await expect.poll(() => glyphPixelSum(page)).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });

  test('builds the pond once on load', async ({ page }) => {
    await page.addInitScript(() => {
      const builds: string[] = [];
      Object.assign(window, { pondBuilds: builds });
      new MutationObserver((records) => {
        for (const record of records) {
          if (record.attributeName === 'data-state') builds.push('build');
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-state'] });
    });
    await page.goto('/');
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
    await page.waitForTimeout(1500);
    const builds = await page.evaluate(
      () => (window as unknown as { pondBuilds: string[] }).pondBuilds,
    );
    expect(builds).toHaveLength(1);
  });

  test('describes the pond for assistive technology', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('img', { name: /koi pond/i })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Koi Pond' })).toBeAttached();
  });

  test('accepts a click to drop food', async ({ page }) => {
    await page.goto('/');
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
    const box = await pond(page).boundingBox();
    if (!box) throw new Error('Pond surface has no size');
    await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.6);
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
  });

  test('rebuilds the scene after a resize', async ({ page }) => {
    await page.goto('/');
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
    await page.setViewportSize({ width: 700, height: 500 });
    const cssWidth = () =>
      page
        .locator('canvas[data-layer="glyphs"]')
        .evaluate((canvas) =>
          canvas instanceof HTMLCanvasElement ? canvas.width / window.devicePixelRatio : 0,
        );
    await expect.poll(cssWidth).toBeCloseTo(700, 0);
  });

  test('toggles the music from the stone basin', async ({ page }) => {
    await page.goto('/');
    const music = page.getByRole('button', { name: 'Music' });
    await expect(music).toHaveAttribute('aria-pressed', 'false');
    await music.click();
    await expect(music).toHaveAttribute('aria-pressed', 'true');
    await music.press('Enter');
    await expect(music).toHaveAttribute('aria-pressed', 'false');
  });

  test('skips missed notes after the page stalls', async ({ page }) => {
    await page.addInitScript(() => {
      const late: number[] = [];
      Object.assign(window, { lateNotes: late });
      const { start } = OscillatorNode.prototype;
      OscillatorNode.prototype.start = function (this: OscillatorNode, when = 0) {
        if (when < this.context.currentTime) late.push(when);
        start.call(this, when);
      };
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Music' }).click();
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const end = performance.now() + 1200;
      while (performance.now() < end);
    });
    await page.waitForTimeout(300);
    const late = await page.evaluate(
      () => (window as unknown as { lateNotes: number[] }).lateNotes,
    );
    expect(late).toEqual([]);
  });

  test('releases the music button when the browser refuses to resume', async ({ page }) => {
    await page.goto('/');
    const music = page.getByRole('button', { name: 'Music' });
    await music.click();
    await expect(music).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => {
      AudioContext.prototype.resume = () => Promise.reject(new Error('audio device is busy'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(music).toHaveAttribute('aria-pressed', 'false');
  });

  test('has no detectable accessibility violations', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('still renders the pond', async ({ page }) => {
    await page.goto('/');
    await expect(pond(page)).toHaveAttribute('data-state', 'running');
    await expect.poll(() => glyphPixelSum(page)).toBeGreaterThan(0);
  });
});
