import { test, expect } from '@playwright/test';

test('Tori keeps contextual suggestions in the scene and clears them on reset', async ({
  page,
}) => {
  await page.goto('#/lesson/tori-feelings');
  const chat = page.frameLocator('iframe[src*="interactive/tori/"]');
  await chat.getByRole('button', { name: 'Help Tori' }).click();
  await expect(chat.getByText(/Без ИИ|ИИ Chrome|ИИ кабинета/)).toHaveCount(0);
  await chat.locator('#help').fill('Take a short nap.');
  await chat.locator('#help').press('Enter');
  await expect(chat.locator('.talk')).toContainText('off my list');
  await chat.locator('#help').fill('I can wash the dishes.');
  await chat.locator('#help').press('Enter');
  await expect(chat.locator('.talk')).toContainText('finally got some sleep');
  await chat.getByText('Сыграть заново').click();
  await expect(chat.locator('#history')).toBeEmpty();
});

test('Feelings opens from the lesson library with all ten activities, theory and audio', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Feelings · Tori/ }).click();
  const lesson = page.frameLocator('iframe[src*="interactive/tori/"]');
  await expect(lesson.locator('nav button')).toHaveCount(10);
  await expect(lesson.locator('h1')).toContainText('feel?');
  for (const name of [
    'Photo talk',
    'Words',
    'Guess it',
    'Listen',
    'One rule',
    'React',
    'Help Tori',
    'Say no',
    'Showtime',
    'Check-in',
  ]) {
    await lesson.locator('nav').getByRole('button', { name }).click();
    await expect(lesson.locator('nav button.on')).toContainText(name);
    if (name === 'Listen') {
      await expect(lesson.locator('audio')).toBeVisible();
      await expect
        .poll(() => lesson.locator('audio').evaluate((x) => (x as HTMLAudioElement).duration))
        .toBeGreaterThan(140);
    }
    if (name === 'One rule')
      await expect(lesson.getByText('Linking verb + adjective')).toBeVisible();
  }
});

test('Feelings Part 2 opens all four audio clips from the library', async ({ page }) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*Feelings Part 2/ }).click();
  const lesson = page.frameLocator('iframe[src*="tori-feelings-2/"]');
  await expect(lesson.locator('nav button')).toHaveCount(10);
  await lesson.locator('nav').getByText('Stories').click();
  await lesson.getByRole('button', { name: '02 · Four voices', exact: true }).click();
  const audio = lesson.locator('#listenBox audio');
  await expect(audio).toHaveJSProperty('paused', true);
  for (const [i, start] of [0, 36, 85, 120].entries()) {
    await lesson.getByRole('button', { name: '▶ ' + (i + 1), exact: true }).click();
    await expect(audio).toHaveJSProperty('paused', false);
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(start);
  }
  await lesson.locator('nav').getByText('Grammar').click();
  await expect(lesson.locator('nav button.on')).toHaveText('Grammar');
});
