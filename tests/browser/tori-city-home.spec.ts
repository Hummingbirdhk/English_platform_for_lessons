import { expect, test } from '@playwright/test';

test('City & Home opens with Mini-Tori, lesson timer, vocabulary, audio and city map', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await page.getByRole('link', { name: /Открыть урок.*My city, my space/ }).click();
  const lesson = page.frameLocator('iframe[src*="tori-city-home"]');
  await expect(lesson.locator('#doll')).toBeVisible();
  await expect(lesson.locator('#clock')).toContainText('60:00');
  await lesson.locator('#dictBtn').click();
  await lesson.locator('#findWord').fill('аптека');
  await expect(lesson.locator('#lexRows')).toContainText('chemist');
  await lesson.locator('#closeLex').click();
  await lesson.getByRole('button', { name: 'Listening', exact: true }).click();
  await expect(lesson.locator('audio')).toHaveCount(2);
  await lesson.getByRole('button', { name: 'City map', exact: true }).click();
  await lesson.getByRole('button', { name: 'Central Park', exact: true }).click();
  await expect(lesson.locator('#q0')).toHaveText('Central Park');
});
