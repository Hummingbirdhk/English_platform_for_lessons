import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { Tori } from '../src/features/tori';
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});
test('opens, searches, follows a link and gives a lesson hint', () => {
  render(
    <MemoryRouter>
      <Tori />
    </MemoryRouter>,
  );
  const launch = () => fireEvent.click(screen.getByLabelText('Спросить Тори'));
  launch();
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByText('Открыть чат'));
  const input = screen.getByLabelText('Сообщение для Тори');
  fireEvent.change(input, { target: { value: 'найди урок про эмоции' } });
  fireEvent.click(screen.getByLabelText('Отправить Тори'));
  fireEvent.click(screen.getByText(/Feelings · Tori/));
  expect(screen.queryByRole('dialog')).toBeNull();
  launch();
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByText('Открыть чат'));
  fireEvent.click(screen.getByText('Подсказка'));
  expect(screen.getByText(/I feel/)).toBeInTheDocument();
  fireEvent.click(screen.getByText(/Тихий режим/));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.getByLabelText('Спросить Тори')).toHaveClass('mt-small');
});
test('occasional run returns to the corner and stops when quiet', () => {
  vi.useFakeTimers();
  const view = render(
    <MemoryRouter>
      <Tori />
    </MemoryRouter>,
  );
  act(() => {
    vi.advanceTimersByTime(64000);
  });
  expect(view.container.querySelector('.mt-run')).toBeTruthy();
  act(() => {
    vi.advanceTimersByTime(4600);
  });
  expect(view.container.querySelector('.mt-run')).toBeNull();
  fireEvent.click(screen.getByLabelText('Спросить Тори'));
  fireEvent.click(screen.getByText('Открыть чат'));
  fireEvent.click(screen.getByText(/Тихий режим/));
  fireEvent.click(screen.getByLabelText('Закрыть чат'));
  act(() => {
    vi.advanceTimersByTime(64000);
  });
  expect(view.container.querySelector('.mt-run')).toBeNull();
});
