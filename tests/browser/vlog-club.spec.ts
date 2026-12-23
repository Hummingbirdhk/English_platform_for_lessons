import { test, expect } from '@playwright/test';

test('Vlog Club opens from lessons, checks sentences and retains work', async ({ page }) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Vlog Club/ }).click();
  const lesson = page.frameLocator('iframe[src*="interactive/vlog-club/"]');
  await expect(lesson.locator('#doll')).toBeVisible();
  await lesson.locator('nav button').nth(1).click();
  const first = lesson.locator('.panel').first();
  for (const word of ['Mia', 'usually', 'films', 'on Saturdays']) {
    await first.getByRole('button', { name: word, exact: true }).click();
  }
  await lesson.getByRole('button', { name: 'Проверить' }).click();
  await expect(lesson.locator('#result')).toContainText('1 / 5');
  await lesson.locator('nav button').nth(4).click();
  await expect(lesson.locator('.article p')).toHaveCount(6);
  await lesson.locator('nav button').nth(5).click();
  await expect(lesson.locator('.test')).toHaveCount(4);
  await page.reload();
  await lesson.locator('nav button').nth(1).click();
  await expect(lesson.locator('#result')).toContainText('1 / 5');
});
