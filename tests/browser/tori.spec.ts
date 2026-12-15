import { test, expect } from '@playwright/test';

test('Tori keeps contextual suggestions in the scene and clears them on reset', async ({
  page,
}) => {
  await page.goto('#/lesson/tori-feelings');
  const chat = page.frameLocator('iframe[src*="interactive/tori/"]');
  await chat.locator('#help').fill('Take a short nap.');
  await chat.locator('#help').press('Enter');
  await expect(chat.locator('.talk')).toContainText('off my list');
  await chat.locator('#help').fill('I can wash the dishes.');
  await chat.locator('#help').press('Enter');
  await expect(chat.locator('.talk')).toContainText('finally got some sleep');
  await chat.getByText('Сыграть заново').click();
  await expect(chat.locator('#dialogue')).toBeEmpty();
});
