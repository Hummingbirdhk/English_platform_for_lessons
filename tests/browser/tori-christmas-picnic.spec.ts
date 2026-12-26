import { test, expect } from '@playwright/test';

test('Christmas picnic plays the story and keeps the grammar round across fullscreen and hints', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Зимний пикник/ }).click();
  const f = page.frameLocator('iframe[src*="tori-christmas-picnic"]');
  await f.getByRole('button', { name: 'Играть!' }).click();
  await f.locator('#full').click();
  await expect(f.locator('.lit')).toHaveCount(1);
  await f.locator('nav button').nth(4).click();
  await expect(f.locator('.ruleRow')).toHaveCount(6);
  await f.locator('.ruleRow').first().click();
  await expect(f.locator('.ruleRow').first()).toHaveClass(/playing/);
  await f.locator('main .primary').click();
  await f.getByRole('button', { name: 'an', exact: true }).click();
  await f.locator('.controls .primary').click();
  await page.getByRole('button', { name: 'На весь экран' }).click();
  await expect(page.locator('.app-header')).toBeHidden();
  await f.locator('.ruleHelp').click();
  await expect(f.locator('dialog .ruleRow')).toHaveCount(6);
  await f.locator('dialog .primary').click();
  await expect(f.locator('.letters')).toContainText('snowman');
  await page.getByRole('button', { name: 'Свернуть', exact: true }).click();
  await expect(f.locator('.letters')).toContainText('snowman');
});
