import { test, expect } from '@playwright/test';
test('Tori coaches one attempted blank at a time and never prints the key', async ({ page }) => {
  await page.goto('#/lesson/tori-city-home');
  const f = page.frameLocator('iframe[src*="tori-city-home"]');
  await f.locator('nav').getByText('Practice').click();
  const q = f.locator('.quiz:visible').last(),
    field = q.locator('input').first(),
    check = q.getByText('Проверить');
  const tip = page.locator('.mt-bubble p');
  await field.fill('my');
  await check.click();
  await expect(tip).toContainText('существительное', { timeout: 2400 });
  await expect(tip).not.toContainText(/mine/i);
  await field.fill('my bike');
  await check.click();
  await expect(tip).toContainText('заменяет');
  await expect(tip).not.toContainText(/mine/i);
  await field.fill('mine');
  await check.click();
  await expect(tip).toHaveCount(0);
  await q.locator('input').nth(5).fill("boy's");
  await check.click();
  await expect(tip).toContainText('апостроф');
  await expect(tip).not.toContainText(/boys['’]/i);
});
test('Practice checks without revealing, then helps with a changed answer', async ({ page }) => {
  await page.goto('#/lesson/practice-04');
  await page.locator('.practice-steps button').nth(2).click();
  const field = page.locator('.practice-fields input').first();
  await field.fill('goed');
  await page.getByRole('button', { name: 'Проверить', exact: true }).click({ timeout: 2500 });
  await expect(page.locator('.mt-bubble p')).toContainText('неправильн');
  await expect(page.locator('main')).not.toContainText('went');
  await field.fill('went');
  await page.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(page.locator('.practice-fields label').first()).toContainText('Верно');
});
test('Tori checks writing after the pupil stops editing and clears the hint on edit', async ({
  page,
}) => {
  await page.goto('#/lesson/practice-01');
  await page.locator('.practice-steps button').nth(1).click();
  const field = page.locator('.practice-card textarea');
  await field.fill('We live in London. She play football.');
  await page.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(page.locator('.mt-bubble p')).toContainText('Предложение 2');
  await expect(page.locator('.mt-bubble p')).not.toContainText('plays');
  await field.fill('We live in London. She plays football.');
  await expect(page.locator('.mt-bubble p')).toHaveCount(0);
});
