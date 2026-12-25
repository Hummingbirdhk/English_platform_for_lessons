import { test, expect } from '@playwright/test';

test('Fullscreen preserves answers and returns to the platform', async ({ page }) => {
  await page.goto('#/lesson/irregular-verbs-holiday');
  const field = page.getByLabel('Verb type for travel');
  await field.selectOption('regular');
  await page.getByRole('button', { name: 'На весь экран' }).click();
  await expect(page.locator('.app-header')).toBeHidden();
  await expect(page.locator('.mini-tori').first()).toBeHidden();
  await expect(field).toHaveValue('regular');
  await page.getByRole('button', { name: 'Свернуть', exact: true }).click();
  await expect(page.locator('.app-header')).toBeVisible();
  await expect(field).toHaveValue('regular');
});

test('Window fallback fills mobile display and Escape works inside the lesson', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
  });
  await page.goto('#/lesson/christmas-mission');
  const frame = page.locator('iframe[src*="christmas-mission"]');
  const start = frame.contentFrame().locator('#start');
  await start.waitFor();
  await page.getByRole('button', { name: 'На весь экран' }).click();
  await expect(page.locator('.app-header')).toBeHidden();
  await expect.poll(() => frame.evaluate((el) => el.clientHeight)).toBeGreaterThan(720);
  await start.press('Escape');
  await expect(page.locator('.app-header')).toBeVisible();
  await expect(start).toBeVisible();
});
