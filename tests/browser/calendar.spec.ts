import { test, expect } from '@playwright/test';

test('Teacher can add, move across weeks, cancel and restore a lesson', async ({ page }) => {
  await page.goto('#/teacher');
  const cal = page.locator('.cal');
  await cal.getByLabel('Перейти к дате').fill('2027-01-03');
  await cal.getByRole('button', { name: 'Добавить занятие 2027-01-03' }).click();
  const dialog = cal.getByRole('dialog');
  await dialog.locator('select').selectOption('student-varya');
  await dialog.getByLabel('Начало').fill('15:00');
  await dialog.getByRole('button', { name: '90 мин' }).click();
  await dialog.getByRole('button', { name: 'Добавить занятие' }).click();
  const card = cal.locator('.cal-event').filter({ hasText: 'Варя' });
  await expect(card).toContainText('15:00 – 16:30');
  await card.click();
  await dialog.getByLabel('Дата').fill('2027-01-05');
  await dialog.getByRole('button', { name: 'Перенести занятие' }).click();
  await expect(card).toContainText('С 03.01.2027');
  await card.click();
  await dialog.getByRole('button', { name: 'Отменить занятие' }).click();
  await dialog.getByRole('button', { name: 'Да, отменить' }).click();
  await expect(card).toContainText('Отмена');
  await page.reload();
  await cal.getByLabel('Перейти к дате').fill('2027-01-05');
  await card.click();
  await dialog.getByRole('button', { name: 'Восстановить занятие' }).click();
  await expect(card).toContainText('90 мин');
  await cal.getByRole('button', { name: 'Предыдущая неделя' }).click();
  await expect(card).toContainText('Перенос');
});

test('Weekly series supports single and group edits across weeks', async ({ page }) => {
  await page.goto('#/teacher');
  const cal = page.locator('.cal');
  const jump = cal.getByLabel('Перейти к дате');
  await jump.fill('2090-01-03');
  await cal.getByRole('button', { name: 'Добавить занятие 2090-01-03' }).click();
  const d = cal.getByRole('dialog');
  const button = (name: string) => d.getByRole('button', { name, exact: true });
  await d.locator('select').selectOption('student-varya');
  await d.getByLabel('Повторять каждую неделю').check();
  await button('Чт').click();
  await d.getByLabel('Повторять до').fill('2090-01-12');
  await expect(d.locator('summary')).toContainText('Занятий · 4');
  await button('Добавить серию').click();
  const cards = cal.locator('.cal-planned');
  await expect(cards).toHaveCount(2);
  await cards.first().click();
  await d.getByLabel('Начало').fill('13:00');
  await button('Перенести занятие').click();
  await expect(cards.first()).toContainText('13:00');
  await expect(cards.last()).toContainText('19:00');
  await cards.last().click();
  await button('Отменить занятие').click();
  await button('Да, отменить').click();
  await expect(cards).toHaveCount(1);
  await page.reload();
  await jump.fill('2090-01-10');
  await cards.last().click();
  await button('Вся серия · 3').click();
  await d.getByLabel('Начало').fill('16:00');
  await button('Перенести серию').click();
  await expect(cards.first()).toContainText('16:00');
  await jump.fill('2090-01-03');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('16:00');
  await cards.first().click();
  await button('Отменить занятие').click();
  await button('Вся серия · 3').click();
  await button('Да, отменить серию').click();
  await expect(cards).toHaveCount(0);
  await jump.fill('2090-01-10');
  await expect(cal.locator('.cal-cancelled')).toHaveCount(2);
});

test('Following edits start at the original session and leave earlier lessons unchanged', async ({
  page,
}) => {
  await page.goto('#/teacher');
  const cal = page.locator('.cal');
  const jump = cal.getByLabel('Перейти к дате');
  await jump.fill('2090-01-03');
  await cal.getByRole('button', { name: 'Добавить занятие 2090-01-03' }).click();
  const d = cal.getByRole('dialog');
  const button = (name: string) => d.getByRole('button', { name, exact: true });
  await d.locator('select').selectOption('student-varya');
  await d.getByLabel('Повторять каждую неделю').check();
  await button('Чт').click();
  await d.getByLabel('Повторять до').fill('2090-01-12');
  await button('Добавить серию').click();
  const cards = cal.locator('.cal-planned');
  await expect(cards).toHaveCount(2);
  await cards.last().click();
  await d.getByLabel('Дата').fill('2090-01-12');
  await button('Это и все последующие занятия · 3').click();
  await d.getByLabel('Начало').fill('16:00');
  await button('90 мин').click();
  await expect(d.locator('summary')).toContainText('Занятий · 3');
  await button('Перенести выбранные').click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('16:00 – 17:30');
  await jump.fill('2090-01-17');
  await expect(cards).toHaveCount(2);
  await cards.first().click();
  await button('Отменить занятие').click();
  await button('Это и все последующие занятия · 2').click();
  await button('Да, отменить выбранные').click();
  await expect(cal.locator('.cal-cancelled')).toHaveCount(2);
  await page.reload();
  await jump.fill('2090-01-03');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('19:00 – 20:00');
  await jump.fill('2090-01-12');
  await expect(cards).toContainText('16:00 – 17:30');
});

test('Weekday edits keep earlier Wednesdays and all Thursdays intact', async ({ page }) => {
  await page.goto('#/teacher');
  const cal = page.locator('.cal');
  const jump = cal.getByLabel('Перейти к дате');
  await jump.fill('2090-01-04');
  await cal.getByRole('button', { name: 'Добавить занятие 2090-01-04' }).click();
  const d = cal.getByRole('dialog');
  const button = (name: string) => d.getByRole('button', { name, exact: true });
  await d.locator('select').selectOption('student-artem');
  await d.getByLabel('Повторять каждую неделю').check();
  await button('Чт').click();
  await d.getByLabel('Повторять до').fill('2090-01-26');
  await button('Добавить серию').click();
  const cards = cal.locator('.cal-planned');
  await expect(cards).toHaveCount(2);
  await jump.fill('2090-01-11');
  await cards.first().click();
  await button('Только по средам с этой даты · 3').click();
  await d.getByLabel('Дата').fill('2090-01-12');
  await expect(d.getByRole('button', { name: 'Перенести выбранные' })).toBeDisabled();
  await d.getByLabel('Дата').fill('2090-01-11');
  await d.getByLabel('Начало').fill('16:00');
  await button('90 мин').click();
  await expect(d.locator('summary')).toContainText('Занятий · 3');
  await button('Перенести выбранные').click();
  await expect(cards.first()).toContainText('16:00 – 17:30');
  await jump.fill('2090-01-18');
  await expect(cards.first()).toContainText('16:00 – 17:30');
  await cards.first().click();
  await button('Отменить занятие').click();
  await button('Только по средам с этой даты · 2').click();
  await button('Да, отменить выбранные').click();
  await expect(cards).toHaveCount(1);
  await page.reload();
  for (const date of ['04', '11', '18', '25']) {
    await jump.fill('2090-01-' + date);
    await expect(cards.last()).toContainText('19:00 – 20:00');
    if (date === '04' || date === '11') {
      await expect(cards).toHaveCount(2);
      await expect(cards.first()).toContainText(date === '04' ? '19:00 – 20:00' : '16:00 – 17:30');
    } else {
      await expect(cards).toHaveCount(1);
      await expect(cal.locator('.cal-cancelled')).toContainText('16:00 – 17:30');
    }
  }
});

test('Create one series with separate Wednesday and Thursday times', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('#/teacher');
  const cal = page.locator('.cal');
  const jump = cal.getByLabel('Перейти к дате');
  await jump.fill('2090-01-04');
  await cal.getByRole('button', { name: 'Добавить занятие 2090-01-04' }).click();
  const d = cal.getByRole('dialog');
  const button = (name: string) => d.getByRole('button', { name, exact: true });
  await d.locator('select').selectOption('student-artem');
  await d.getByLabel('Повторять каждую неделю').check();
  await button('Чт').click();
  await d.getByLabel('Повторять до').fill('2090-01-12');
  await button('30 мин').click();
  const split = d.getByLabel('Разное время по дням');
  await split.check();
  const wed = d.getByLabel('Среда · МСК');
  await wed.fill('');
  await expect(button('Добавить серию')).toBeDisabled();
  await wed.fill('18:30');
  await expect(d.getByLabel('Четверг · МСК')).toHaveValue('19:00');
  await split.uncheck();
  await expect(d.getByLabel('Начало · МСК')).toHaveValue('19:00');
  await split.check();
  await expect(wed).toHaveValue('18:30');
  expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await d.locator('summary').click();
  await expect(d.locator('.cal-preview li')).toHaveText([
    '04.01.2090 18:30 · 30 мин',
    '05.01.2090 19:00 · 30 мин',
    '11.01.2090 18:30 · 30 мин',
    '12.01.2090 19:00 · 30 мин',
  ]);
  await button('Добавить серию').click();
  const cards = cal.locator('.cal-planned');
  await expect(cards).toHaveCount(2);
  await page.reload();
  await jump.fill('2090-01-11');
  await expect(cards.first()).toContainText('18:30 – 19:00');
  await expect(cards.last()).toContainText('19:00 – 19:30');
  await cards.last().click();
  await expect(button('Вся серия · 4')).toBeVisible();
});
