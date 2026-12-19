import { expect, test } from '@playwright/test';

test('Family Café opens from Lessons and awards stickers for family and café', async ({ page }) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*В гостях у Тори/ }).click();
  const game = page.frameLocator('iframe[src*="tori-family-cafe"]');
  await game.getByText('Играть!', { exact: true }).click();
  await game.getByRole('button', { name: 'My family' }).click();
  for (const relative of ['mummy', 'daddy', 'brother', 'sister', 'grandma', 'grandpa']) {
    await game.getByRole('button', { name: relative, exact: true }).click();
    await expect(game.locator('.repeat')).toContainText('my ' + relative);
  }
  await game.getByRole('button', { name: 'Tori’s Café' }).click();
  for (const item of ['a sandwich', 'a banana', 'some chips', 'an apple', 'a burger']) {
    await expect(game.locator('.comic')).toContainText(item);
    await game.getByRole('button', { name: item, exact: true }).click();
    await expect(game.locator('.plate svg')).toBeVisible();
    await game.locator('main .primary').click();
  }
  await expect(game.locator('.album .got')).toHaveCount(2);
});
