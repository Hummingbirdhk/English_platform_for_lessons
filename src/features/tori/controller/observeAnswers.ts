import { activity } from './activity';
import { readAttempt } from './attempt';
import { clue, clean } from '../lib/coach';
import { writingHint } from '../lib/writing';
import { prompts } from '../lib/prompts';

export function observeAnswers(path: string, show: (s: string) => void) {
  const attempts = new Set<string>();
  let child: Document | null = null,
    timer = 0,
    expire = 0,
    pending: AbortController | undefined;
  function reset() {
    pending?.abort();
    clearTimeout(timer);
    clearTimeout(expire);
    show('');
  }
  function display(text: string) {
    show(text);
    expire = window.setTimeout(() => show(''), 16000);
  }
  function check(doc: Document, button: Element) {
    const { step, busy } = activity(path);
    if (busy) return;
    const item = button.closest('.hot-wheels-writing')
      ? undefined
      : readAttempt(doc, button, path, step);
    if (!item) {
      const free = button.closest('.practice-card,.hot-wheels-writing')?.querySelector('textarea');
      if (free && !free.closest('.practice-fields')) review(free);
      return;
    }
    const id = step + '/' + item.id;
    const retry = attempts.has(id);
    attempts.add(id);
    const tips = prompts(path, step, '');
    const hint = clue(path, step, item, retry, tips[retry ? 1 : 0]);
    // Neither free model output nor the student's submitted text is rendered.
    const expected = clean(item.key);
    const safe =
      expected.length > 1 &&
      clean(hint)
        .split(/[^a-zа-яё']+/)
        .includes(expected)
        ? 'Сравни своё решение с условием. Что ты мог упустить?'
        : hint;
    display([item.location, safe].filter(Boolean).join(' · '));
  }
  async function review(el: HTMLTextAreaElement) {
    const value = el.value.trim();
    if (value.length < 4 || !/[a-z]/i.test(value)) return;
    const task = activity(path);
    if (task.busy) return;
    const id =
      'writing/' +
      task.step +
      '/' +
      Array.from(el.ownerDocument.querySelectorAll('textarea')).indexOf(el);
    const retry = attempts.has(id);
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const timeout = window.setTimeout(() => controller.abort(), 9000);
    const result = await writingHint(value, retry, controller.signal);
    clearTimeout(timeout);
    if (controller.signal.aborted || !el.isConnected || value !== el.value.trim()) return;
    const current = activity(path);
    if (current.busy || current.key !== task.key) return;
    if (result) {
      attempts.add(id);
      display(result);
    } else if (el.closest('.practice-card'))
      display('Сверь с заданием: все ли пункты ты раскрыл? Я не ставлю оценку за свободный текст.');
  }
  function handle(event: Event) {
    const el = event.target as Element | null;
    if (
      !el?.closest ||
      el.closest('.mini-tori') ||
      (!el.closest('main') && el.ownerDocument === document)
    )
      return;
    const doc = el.ownerDocument;
    if (event.type === 'focusout') {
      if (
        el.matches('textarea') &&
        !el.closest('.practice-fields,.practice-card,.hot-wheels-writing')
      ) {
        reset();
        timer = window.setTimeout(() => review(el as HTMLTextAreaElement), 350);
      }
      return;
    }
    if (event.type !== 'click') {
      reset();
      return;
    }
    const button = el.closest('button');
    if (!button) return;
    reset();
    if (
      button.matches(
        '.irv-check,[data-coach-check],.quiz .tools .dark,.mapq .tools .dark,.activity .check,.hot-wheels-writing__footer button:first-of-type,.lesson-card .ant-btn-primary,#checkDict,#checkAnagram',
      ) ||
      (path.endsWith('tori-family-cafe') &&
        button.getAttribute('onclick')?.startsWith('answer(')) ||
      (path.endsWith('tori-feelings') && button.getAttribute('onclick')?.startsWith('choose(')) ||
      (path.endsWith('tori-picnic') && button.closest('main'))
    ) {
      timer = window.setTimeout(() => check(doc, button), 0);
    }
  }
  function bind(doc: Document, add: boolean) {
    for (const name of ['click', 'input', 'play', 'focusout', 'pointerdown']) {
      if (add) doc.addEventListener(name, handle, true);
      else doc.removeEventListener(name, handle, true);
    }
  }
  function connect() {
    const next =
      document.querySelector<HTMLIFrameElement>('main iframe[src*="interactive/"]')
        ?.contentDocument ?? null;
    if (next === child) return;
    if (child) bind(child, false);
    child = next;
    if (child) bind(child, true);
  }
  bind(document, true);
  connect();
  document.addEventListener('load', connect, true);
  document.addEventListener('visibilitychange', reset);
  return () => {
    bind(document, false);
    if (child) bind(child, false);
    document.removeEventListener('load', connect, true);
    document.removeEventListener('visibilitychange', reset);
    reset();
  };
}
