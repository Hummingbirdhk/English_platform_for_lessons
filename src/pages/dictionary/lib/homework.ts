import { z } from 'zod';
import { deckList, type Deck } from './decks';

export const assignments = z.array(
  deckList.element.extend({
    student_id: z.string(),
    deck_id: z.string(),
    due_date: z.string().nullable(),
    created_at: z.string(),
    archived: z.boolean(),
    deck_marks: z.array(
      z.object({ card_index: z.number().int().nonnegative(), known: z.boolean() }),
    ),
  }),
);
export type Assignment = z.infer<typeof assignments>[number];

export function report({
  cards,
  deck_marks,
}: {
  cards: Deck['cards'];
  deck_marks: Assignment['deck_marks'];
}) {
  const ratings = new Map(deck_marks.map((m) => [m.card_index, m.known]));
  const known: number[] = [],
    repeat: number[] = [],
    unrated: number[] = [];
  const items = cards.map((card, i) => {
    const value = ratings.get(i);
    (value === undefined ? unrated : value ? known : repeat).push(i);
    return { ...card, known: value === true };
  });
  return { cards: items, known, repeat, unrated };
}
export function localDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function dateLabel(date: string) {
  return date.slice(0, 10).split('-').reverse().join('.');
}
