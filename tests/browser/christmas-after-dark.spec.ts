import { test, expect } from '@playwright/test';

test('Christmas After Dark opens from My lessons with both routes, atlas, Tori and dice', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Christmas After Dark/ }).click();
  const lesson = page.frameLocator('iframe[src*="interactive/christmas-after-dark/"]');
  await expect(lesson.locator('nav button')).toHaveCount(6);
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
