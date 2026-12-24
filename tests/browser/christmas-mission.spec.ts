import { test, expect } from '@playwright/test';

test('Christmas Mission keeps the tree, snowball game and board in the same lesson', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Christmas Mission/ }).click();
  const lesson = page.frameLocator('iframe[src*="interactive/christmas-mission/"]');
  await expect(lesson.locator('nav button')).toHaveCount(5);
  await expect(lesson.locator('#garland svg')).toBeVisible();
  await expect(lesson.locator('#worldSnow .flake').first()).toBeAttached();
  await lesson.locator('#friend').click();
  await expect(lesson.locator('#friend span')).toHaveText('Your turn!');
  await lesson.locator('#frost').click();
  await expect(lesson.locator('#friend span')).toHaveText('Nice shot!');
  await lesson.locator('#start').click();
  await lesson.getByRole('button', { name: /decorates/ }).click();
  await expect(lesson.locator('.scene b')).toContainText('1 / 10');
  await lesson.locator('nav button').nth(4).click();
  await lesson.getByRole('button', { name: 'Бросить кубик' }).click();
  await expect(lesson.locator('.stamp')).toContainText('декабря');
  await lesson.locator('nav button').first().click();
  await expect(lesson.locator('.scene b')).toContainText('1 / 10');
});
