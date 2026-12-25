import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import * as catalog from '../../src/content/loadContent';
import type { Lesson } from '../../src/content/types';
import { LessonPage } from '../../src/pages/lesson/LessonPage';

afterEach(() => {
  vi.restoreAllMocks();
});

const examples: Lesson[] = [
  {
    id: 'new-reading-lesson',
    title: 'A new story',
    topic: 'Stories',
    level: 'A2',
    sections: [
      { type: 'intro', id: 'opening', title: 'Chapter one', body: 'Read the first chapter.' },
    ],
  },
  {
    id: 'new-interactive-lesson',
    title: 'A new adventure',
    topic: 'Travel',
    level: 'B1',
    sections: [
      {
        type: 'embed',
        id: 'interactive',
        title: 'Travel map',
        src: './interactive/new-map/index.html',
      },
    ],
  },
];

it.each(examples)(
  'automatically offers fullscreen for a newly registered lesson: $id',
  (lesson) => {
    const content = catalog.loadAllContent();
    vi.spyOn(catalog, 'loadAllContent').mockReturnValue({
      ...content,
      lessons: [...content.lessons, lesson],
    });
    render(
      <MemoryRouter initialEntries={['/lesson/' + lesson.id]}>
        <Routes>
          <Route path="/lesson/:lessonId" element={<LessonPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const activity = () =>
      lesson.sections[0]?.type === 'embed'
        ? screen.getByTitle('Travel map')
        : screen.getByText('Read the first chapter.');
    const original = activity();
    fireEvent.click(screen.getByRole('button', { name: 'На весь экран' }));
    fireEvent.click(screen.getByRole('button', { name: 'Свернуть' }));
    expect(activity()).toBe(original);
    expect(screen.getByRole('button', { name: 'На весь экран' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  },
);
