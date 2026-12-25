import { test, expect } from '@playwright/test';

test('An ordinary lesson opens the full image and keeps the answer', async ({ page }) => {
  await page.goto('#/lesson/irregular-verbs-holiday');
  const field = page.getByLabel('Verb type for travel');
  await field.selectOption('regular');
  await page.getByRole('button', { name: 'На весь экран' }).click();
  await page
    .locator('.lesson-viewport main')
    .last()
    .evaluate((root) => {
      const img = document.createElement('img');
      img.src = './interactive/christmas-after-dark/lucia.webp';
      img.alt = 'Lucia';
      img.width = 130;
      root.prepend(img);
    });
  await page.getByAltText('Lucia').click();
  const viewer = page.getByRole('dialog', { name: 'Просмотр иллюстрации' });
  await expect(viewer).toBeVisible();
  expect(await viewer.locator('img').evaluate((el) => el.clientWidth)).toBeGreaterThan(300);
  await viewer.getByRole('button', { name: 'Закрыть' }).click();
  await expect(field).toHaveValue('regular');
});

test('Dynamic HTML illustrations use the original and leave game controls alone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('#/lesson/christmas-mission');
  const frame = page.frameLocator('iframe[src*="christmas-mission"]');
  await frame.locator('#start').waitFor();
  await frame.locator('#task').evaluate((body) => {
    const img = document.createElement('img');
    img.alt = 'Mexico';
    img.src = '../christmas-after-dark/lucia.webp';
    img.dataset.zoomSrc = '../christmas-after-dark/las-posadas.webp';
    img.width = 140;
    body.prepend(img);
  });
  const image = frame.getByAltText('Mexico');
  await image.click();
  const dialog = page.getByRole('dialog', { name: 'Просмотр иллюстрации' });
  await expect(dialog.locator('img')).toHaveAttribute('src', /las-posadas.webp$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await image.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  await frame.locator('#friend').click();
  await expect(dialog).toBeHidden();
});
