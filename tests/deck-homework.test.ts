import { it, expect } from 'vitest';
import { report } from '../src/pages/dictionary/lib/homework';
it('distinguishes an explicit repeat from an unseen card and ignores personal progress', () => {
  const cards = ['one', 'two', 'three'].map((term) => ({ term, translation: term, known: true }));
  const result = report({
    cards,
    deck_marks: [
      { card_index: 1, known: false },
      { card_index: 0, known: true },
    ],
  });
  expect(result.known).toEqual([0]);
  expect(result.repeat).toEqual([1]);
  expect(result.unrated).toEqual([2]);
  expect(result.cards.map((c) => c.known)).toEqual([true, false, false]);
  expect(report({ cards, deck_marks: [] }).known).toEqual([]);
});
