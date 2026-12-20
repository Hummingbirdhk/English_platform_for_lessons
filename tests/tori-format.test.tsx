import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ToriText } from '../src/features/tori/ui/ToriText';

it('formats Tori explanations without losing line breaks or interpreting HTML', () => {
  const { container } = render(
    <ToriText text={'**look after** и **look for**\n\n*I look after my dog.* <b>text</b>'} />,
  );
  expect(container.textContent).toBe('look after и look for\n\nI look after my dog. <b>text</b>');
  expect(container.querySelectorAll('strong')).toHaveLength(2);
  expect(container.querySelector('em')).toHaveTextContent('I look after my dog.');
  expect(container.querySelector('b')).toBeNull();
});
it('keeps stray stars and arithmetic intact', () => {
  const { container } = render(<ToriText text={'2 * 3 * 4\n**unfinished'} />);
  expect(container.textContent).toBe('2 * 3 * 4\n**unfinished');
});
