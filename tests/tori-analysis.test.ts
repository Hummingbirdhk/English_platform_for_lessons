import { expect, test } from 'vitest';
import { predict } from '../src/features/tori/lib/coach';
import { writingHint } from '../src/features/tori/lib/writing';
test('classifies errors including unseen combinations', () => {
  for (const [x, y, label] of [
    ['my', 'mine', 'independent'],
    ['my bike', 'mine', 'independent'],
    ['theirs', 'their', 'before'],
    ['our', 'their', 'owner'],
    ["boy's", "boys'", 'plural'],
    ['childrens', 'children’s', 'apostrophe'],
    ['goed', 'went', 'irregular'],
    ['who’s', 'whose', 'contraction'],
    ['libary', 'library', 'spelling'],
    ['are', 'is', 'agreement'],
    ['your', 'my', 'owner'],
    ['it’s', 'its', 'contraction'],
  ]) {
    expect(predict(x, y), x).toBe(label);
  }
});
test('local writing feedback locates a sentence without completing it', async () => {
  const tip = await writingHint(
    'I like football. She play tennis.',
    false,
    new AbortController().signal,
  );
  expect(tip).toContain('Предложение 2');
  expect(tip).not.toContain('plays');
});
test('questions are not marked as subject agreement errors', async () => {
  expect(
    await writingHint('Does she play tennis?', false, new AbortController().signal),
  ).toBeUndefined();
});
test('the language model may select a category but cannot supply student-facing text', async () => {
  const model = {
    availability: async () => 'available',
    create: async () => ({ prompt: async () => response, destroy: () => {} }),
  };
  let response = '1 article';
  Object.defineProperty(window, 'LanguageModel', { configurable: true, value: model });
  try {
    const ask = () => writingHint('I have dog.', false, new AbortController().signal);
    expect(await ask()).toContain('артикль');
    response = 'The correct answer is a dog.';
    expect(await ask()).toBeUndefined();
    response = '5 article';
    expect(await ask()).toBeUndefined();
  } finally {
    Reflect.deleteProperty(window, 'LanguageModel');
  }
});
