import { z } from 'zod';
import { normalize } from './lookup';

const card = z.object({
  term: z.string(),
  translation: z.string(),
  example: z.object({ en: z.string(), ru: z.string().optional() }).optional(),
  known: z.boolean(),
  source: z.string().optional(),
});
export const deckList = z.array(
  z.object({ id: z.string().uuid(), name: z.string(), cards: z.array(card), revision: z.number() }),
);
export type Deck = z.infer<typeof deckList>[number];
export type Word = Omit<z.infer<typeof card>, 'known'>;
const pair = (w: Word) => JSON.stringify([normalize(w.term), normalize(w.translation)]);
export function collect(cards: Deck['cards'], words: Word[]) {
  const keys = new Set(cards.map(pair));
  const next = cards.slice();
  for (const { term, translation, example, source } of words) {
    const key = pair({ term, translation });
    if (!term.trim() || !translation.trim() || keys.has(key)) continue;
    keys.add(key);
    next.push({
      term: term.trim(),
      translation: translation.trim(),
      example,
      source,
      known: false,
    });
  }
  return next;
}
export function grade(cards: Deck['cards'], index: number, known: boolean) {
  return cards.map((c, i) => (i === index ? { ...c, known } : c));
}
export function remaining(cards: Deck['cards']) {
  return cards.flatMap((c, i) => (c.known ? [] : [i]));
}
export function shuffle(order: number[]) {
  const next = order.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
