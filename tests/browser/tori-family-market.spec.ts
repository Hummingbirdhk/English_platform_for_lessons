import { expect, test } from '@playwright/test';

test('Market Day follows Family Café and lets the learner fill both baskets', async ({ page }) => {
  await page.goto('#/lessons');
  const cafe = page.locator('article:has(a[href$="/lesson/tori-family-cafe"])');
  const market = cafe.locator('xpath=following-sibling::article[1]').getByRole('link');
  await expect(market).toHaveAttribute('href', /\/lesson\/tori-family-market$/);
  await market.click();
  const game = page.frameLocator('iframe[src*="tori-family-market"]');
  await game.getByText('Играть!', { exact: true }).click();
  await game.locator('nav button').nth(4).click();
  for (const fruit of ['apple', 'orange', 'plum']) {
    await game.locator('.shelf').getByRole('button', { name: fruit }).click();
    await game.locator('.basket').first().click();
  }
  for (const vegetable of ['onion', 'carrot', 'potato']) {
    await game.locator('.shelf').getByRole('button', { name: vegetable }).click();
    await game.locator('.basket').last().click();
  }
  await expect(game.getByRole('status')).toContainText('Thank you!');
});
