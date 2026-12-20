import { it, expect } from 'vitest';
import { plan } from '../supabase/functions/tori-ai/plan';

it('keeps student writing out of model requests', () => {
  expect(plan({ kind: 'chat', question: 'private' }, false)).toBeNull();
  expect(plan({ kind: 'card', term: 'apple' }, false)).toBeNull();
  expect(
    plan({ kind: 'hint', lesson: 'tori-city-home', step: 4, question: 'private' }, false),
  ).toEqual({ kind: 'hint', lesson: 'tori-city-home', step: 4 });
  expect(plan({ kind: 'hint', lesson: 'private', step: 1 }, false)).toBeNull();
});
it('limits teacher requests and normalizes dictionary keys', () => {
  expect(plan({ kind: 'card', term: ' Look  After ' }, true)).toEqual({
    kind: 'card',
    term: 'look after',
  });
  expect(plan({ kind: 'chat', question: 'x'.repeat(601) }, true)).toBeNull();
  expect(plan({ kind: 'chat', question: 'test@example.com' }, true)).toBeNull();
  expect(plan({ kind: 'chat', question: 'Explain have got' }, true)?.kind).toBe('chat');
});
