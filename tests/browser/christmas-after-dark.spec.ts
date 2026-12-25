import { test, expect } from '@playwright/test';

test('Christmas After Dark opens from My lessons with both routes, atlas, Tori and dice', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Christmas After Dark/ }).click();
  const lesson = page.frameLocator('iframe[src*="interactive/christmas-after-dark/"]');
  await expect(lesson.locator('nav button')).toHaveCount(6);
  await lesson.locator('section .winter-square').click();
  await expect(lesson.locator('dialog .winter-square')).toHaveCSS(
    'background-image',
    /winter-square\.png/,
  );
  await lesson.locator('dialog .close').click();
  await lesson.locator('#mode').click();
  await expect(lesson.locator('#mode')).toContainText('60');
  await lesson.locator('#next').click();
  await expect(lesson.locator('.pin')).toHaveCount(6);
  await lesson.locator('#motion').click();
  await lesson.locator('#tori').click();
  await expect(lesson.locator('#bubble')).toBeVisible();
  await lesson.locator('nav button').nth(4).click();
  await expect(lesson.locator('.tile')).toHaveCount(25);
  await lesson.locator('#roll').click();
  await expect(lesson.locator('.tile .pawn')).toHaveCount(1);
});

for (const fallback of [false, true]) {
  test(`Christmas After Dark keeps the current activity when toggling ${fallback ? 'window' : 'fullscreen'} mode`, async ({
    page,
  }) => {
    await page.goto('#/lesson/christmas-after-dark');
    const frame = page.locator('iframe[src*="christmas-after-dark"]');
    const lesson = frame.contentFrame();
    await lesson.locator('#next').click();
    await lesson.locator('.pin').nth(2).click();
    if (fallback) {
      await lesson.locator('html').evaluate((root) => {
        Object.defineProperty(root, 'requestFullscreen', {
          value: () => Promise.reject(new Error('Unavailable')),
        });
      });
    }
    const toggle = lesson.locator('#fullscreen');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => frame.evaluate((el) => Math.round(el.getBoundingClientRect().height)))
      .toBe(page.viewportSize()?.height);
    if (fallback) await toggle.press('Escape');
    else await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(lesson.locator('.pin.on')).toHaveText('3');
    await expect(page.locator('.app-header')).toBeVisible();
  });
}

test('Atlas, film and reading illustrations open as distinct high-resolution images', async ({
  page,
}) => {
  await page.goto('#/lesson/christmas-after-dark');
  const lesson = page.frameLocator('iframe[src*="christmas-after-dark"]');
  const sources = new Set<string>();
  await lesson.locator('nav button').nth(1).click();
  for (let i = 0; i < 8; i++) {
    if (i < 6) await lesson.locator('.pin').nth(i).click();
    else
      await lesson
        .locator('nav button')
        .nth(i - 4)
        .click();
    const thumbnail = lesson.locator('section .art.mini');
    await thumbnail.click();
    const enlarged = lesson.locator('dialog .art');
    await expect(enlarged).toHaveCSS('background-size', 'cover');
    const info = await enlarged.evaluate(async (el) => {
      const image = new Image();
      image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
      await image.decode();
      return { url: image.src, size: Math.min(image.naturalWidth, image.naturalHeight) };
    });
    expect(info.size).toBeGreaterThanOrEqual(1024);
    sources.add(info.url);
    await lesson.locator('dialog .close').click();
  }
  expect(sources.size).toBe(8);
});
