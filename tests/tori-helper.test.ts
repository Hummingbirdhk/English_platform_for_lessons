import { expect, test } from 'vitest';
import { answer } from '../src/features/tori/lib/answer';
test('finds a lesson in Russian and explains grammar', () => {
  expect(answer('найди урок про путешествия', '/').links[0].to).toMatch(/^\/lesson\//);
  expect(answer('объясни Present Simple', '/').links[0].to).toBe(
    '/materials/grammar-present-simple',
  );
  expect(answer('Present Simple', '/').text).toContain('She goes');
});
test('uses the lesson, not personal data', () => {
  expect(answer('Подсказка', '/lesson/tori-feelings', 5).text).toContain('sound');
  expect(answer('как перевести exhausted?', '/').text).toContain('без сил');
  expect(answer('переведи без сил', '/').text).toContain('exhausted');
  expect(answer('qzxxyyy', '/').text).toContain('Не нашла');
});
