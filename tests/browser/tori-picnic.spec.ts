import { expect, test } from '@playwright/test';

test('Picnic opens from Lessons and responds to letters and family answers', async ({ page }) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Пикник с Тори/ }).click();
  const game = page.frameLocator('iframe[src*="tori-picnic"]');
  await game.getByText('Играть!', { exact: true }).click();
  await expect(game.getByText('Hello!', { exact: true })).toBeVisible();
  await game.getByRole('button', { name: 'Чья это пара?' }).click();
  await game.getByRole('button', { name: 'a', exact: true }).click();
  await game.getByRole('button', { name: /Дальше/ }).click();
  await expect(game.getByText('B', { exact: true })).toBeVisible();
  await game.getByRole('button', { name: 'Семейный альбом' }).click();
  await game.getByRole('button', { name: 'She', exact: true }).click();
  await expect(game.getByRole('button', { name: /Дальше/ })).toBeVisible();
});
