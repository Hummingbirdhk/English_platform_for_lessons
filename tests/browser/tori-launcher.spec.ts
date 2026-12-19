import { test, expect } from '@playwright/test';

for (const width of [390, 1280]) {
  test('Tori offers a comic bubble before chat at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => localStorage.setItem('mini-tori-quiet', 'yes'));
    await page.goto('#/lesson/tori-city-home');
    const tori = page.getByRole('button', { name: 'Спросить Тори' });
    await expect(tori).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect((await tori.boundingBox())!.height).toBeGreaterThan(width === 390 ? 85 : 125);
    const pos = await tori.boundingBox();
    if (!pos) throw new Error('Tori is missing');
    await page.mouse.move(pos.x + 25, pos.y + 30);
    await page.mouse.down();
    await page.mouse.move(30, pos.y + 30, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('.mt-left')).toBeVisible();
    await expect(page.locator('.mt-bubble')).toHaveCount(0);
    await tori.click();
    const chat = page.getByRole('dialog', { name: 'Чат с Тори' });
    await expect(chat).toHaveCount(0);
    const phrase = page.locator('.mt-bubble p');
    const first = await phrase.innerText();
    await page.getByRole('button', { name: 'Ещё фраза' }).click();
    await expect(phrase).not.toHaveText(first);
    await page.getByRole('button', { name: 'Открыть чат' }).click();
    await expect(chat).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(chat).toHaveCount(0);
    await tori.press('Enter');
    await expect(phrase).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(phrase).toHaveCount(0);
  });
}
