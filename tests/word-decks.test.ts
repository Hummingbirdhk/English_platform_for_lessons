import { it, expect } from 'vitest';
import { collect, grade, remaining } from '../src/pages/dictionary/lib/decks';
const word = { term: 'look after', translation: 'заботиться о' };
it('collects a pair once and preserves different meanings', () => {
  const cards = collect(
    [],
    [word, { ...word, term: ' LOOK  AFTER ' }, { ...word, translation: 'присматривать за' }],
  );
  expect(cards).toHaveLength(2);
  expect(collect(grade(cards, 0, true), [word])[0].known).toBe(true);
});
it('repeats only words that still need practice', () => {
  const cards = collect([], [word, { term: 'cat', translation: 'кот' }]);
  const next = grade(cards, 0, true);
  expect(remaining(next)).toEqual([1]);
  expect(remaining(grade(next, 0, false))).toEqual([0, 1]);
  expect(remaining(cards)).toEqual([0, 1]);
});
