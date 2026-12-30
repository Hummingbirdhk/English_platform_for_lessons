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
  await expect(lesson.locator('#result')).toContainText('1 / 10');
  await expect(lesson.locator('.panel')).toHaveCount(10);
  await lesson.locator('nav button').nth(2).click();
  await expect(lesson.locator('.test')).toHaveCount(10);
  await lesson.locator('nav button').nth(3).click();
  await expect(lesson.locator('.pair')).toHaveCount(10);
  await lesson.locator('nav button').nth(4).click();
  await lesson.getByRole('button', { name: /Бросить кубик/ }).click();
  await expect(lesson.locator('.qcard')).toHaveCount(2);
  await lesson.locator('.qcard').first().click();
  await lesson.getByRole('button', { name: /Зачёт/ }).click();
  await expect(lesson.getByText('Игрок 2 · твой ход')).toBeVisible();
  await lesson.locator('nav button').nth(5).click();
  await expect(lesson.locator('.article p')).toHaveCount(6);
  await lesson.locator('nav button').nth(6).click();
  await expect(lesson.locator('.test')).toHaveCount(4);
  await page.reload();
  await lesson.locator('nav button').nth(1).click();
  await expect(lesson.locator('#result')).toContainText('1 / 10');
});

test('Scrolling an embedded lesson keeps its visible area clear of the header', async ({
  page,
}) => {
  await page.goto('#/lesson/vlog-club');
  const frame = page.locator('iframe[src*="interactive/vlog-club/"]');
  await expect(frame).toBeVisible();

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 640 });
    await frame.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await expect
      .poll(() =>
        frame.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            document.elementFromPoint(rect.left + rect.width / 2, Math.max(rect.top, 0) + 32) === el
          );
        }),
      )
      .toBe(true);
  }
});
