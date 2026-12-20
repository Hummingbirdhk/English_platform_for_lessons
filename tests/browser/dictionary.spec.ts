import { test, expect } from '@playwright/test';
test('dictionary looks up a phrase only on request and clears old results', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  let count = 0;
  await page.route('https://freedictionaryapi.com/**', (route) => {
    count++;
    return route.fulfill({
      json: {
        entries: [
          {
            partOfSpeech: 'verb',
            senses: [
              {
                definition: 'to take care of',
                subsenses: [
                  {
                    definition: 'to care for',
                    translations: [{ language: { code: 'ru' }, word: 'присматривать за' }],
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });
  await page.goto('#/dictionary');
  const search = page.getByRole('searchbox');
  await search.fill('Look  after');
  const panel = page.locator('.dictionary-catalog .dictionary-online');
  await expect(panel.getByRole('button')).toBeVisible();
  expect(count).toBe(0);
  await panel.getByRole('button').click();
  await expect(panel).toContainText('присматривать за');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(377);
  await search.fill('sunshine');
  await expect(panel).not.toContainText('присматривать за');
  await search.fill('look after');
  await panel.getByRole('button').click();
  await expect(panel).toContainText('присматривать за');
  expect(count).toBe(1);
});
