import type { Attempt } from '../lib/coach';

// Only lesson controls explicitly marked wrong by the exercise are eligible.
export function readAttempt(
  doc: Document,
  trigger: Element,
  path: string,
  step: number,
): Attempt | undefined {
  const scope = trigger.closest('.quiz,.mapq,.activity,.practice-card,.irv-page');
  if (!scope) {
    const cafe =
      path.endsWith('tori-family-cafe') &&
      trigger.getAttribute('onclick')?.startsWith('answer(') &&
      /Посмотри на портрет|Сколько героев|Послушай заказ/.test(
        doc.querySelector('.tip')?.textContent ?? '',
      );
    const routine =
      path.endsWith('present-simple-01') &&
      trigger.closest('.lesson-card')?.querySelector('.ant-alert-error');
    const vocab = path.endsWith('vocabulary-modules-1-2') && doc.querySelector('.feedback.bad');
    if (cafe || routine || vocab)
      return {
        id: 'item',
        location: '',
        value: trigger.textContent ?? '',
        key: '',
        index: 0,
        group: 0,
        kind: 'choice',
      };
    if (path.endsWith('tori-feelings') || path.endsWith('tori-picnic')) {
      const bad = doc.querySelector<HTMLElement>('#content button.no,main button.no');
      if (bad)
        return {
          id: bad.getAttribute('onclick')?.split(',')[0] ?? 'pick',
          value: bad.innerText,
          key: '',
          location: '',
          index: 0,
          group: 0,
          kind: 'choice',
        };
    }
    return;
  }
  const group = Array.from(
    scope.parentElement?.closest('.grid')?.querySelectorAll('.quiz') ?? [],
  ).indexOf(scope);
  const fields = Array.from(
    scope.querySelectorAll<HTMLElement>(
      '[data-key],[data-coach-key],.mapq .line button,.control[data-answer]',
    ),
  );
  for (const [index, el] of fields.entries()) {
    const native = el.hasAttribute('data-coach-key');
    const wrong = native
      ? !!el.dataset.coachKey && !el.classList.contains('irv-feedback--correct')
      : el.matches('.bad,[aria-invalid=true]');
    if (!wrong) continue;
    const field = native ? el.closest('label')?.querySelector('input,select,textarea') : el;
    const value = (
      el.dataset.coachValue ??
      (field?.matches('input,select,textarea')
        ? (field as HTMLInputElement).value
        : field?.textContent) ??
      ''
    ).trim();
    if (!value || value === '…') continue;
    const key = (el.dataset.coachKey ?? el.dataset.key ?? el.dataset.answer ?? '').split('|')[0];
    const row = el.closest('.line');
    const n = row ? Array.from(scope.querySelectorAll('.line')).indexOf(row) : index;
    const blanks = Array.from(row?.querySelectorAll('[data-key]') ?? []);
    const location =
      '№' + (n + 1) + (blanks.length > 1 ? ', пропуск ' + (blanks.indexOf(el) + 1) : '');
    const kind = scope.matches('.mapq')
      ? 'map'
      : field?.matches('textarea')
        ? 'meaning'
        : field?.matches('input:not([type=checkbox],[type=radio])') ||
            (path.includes('irregular-verbs') && step === 1)
          ? 'gap'
          : 'choice';
    return { id: group + '-' + index, value, key, location, index, group, kind };
  }
}
