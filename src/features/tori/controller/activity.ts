import { prompts } from '../lib/prompts';

function visibleCard(doc: Document) {
  const cards = Array.from(doc.querySelectorAll('.lesson-content > *'));
  return cards.findIndex((c) => {
    const box = c.getBoundingClientRect();
    return box.top < innerHeight * 0.55 && box.bottom > innerHeight * 0.25;
  });
}
function paused(doc: Document) {
  return !!(
    doc.activeElement?.matches('input,textarea,select,[contenteditable=true]') ||
    doc.querySelector('dialog[open],[aria-modal=true]') ||
    Array.from(doc.querySelectorAll('audio,video')).some((a) => !(a as HTMLMediaElement).paused) ||
    doc.defaultView?.speechSynthesis?.speaking
  );
}
function detailForCity(doc: Document, step: number) {
  if (doc.querySelector('#lex:not([hidden])')) return 'lex';
  if (step === 4) {
    const active = doc.querySelector('.mapq .current button');
    if (active) return active.id.slice(1);
    if (doc.querySelector('#mapresult')?.textContent === '8 / 8') return 'success';
    return 'free';
  }
  const quizzes = Array.from(doc.querySelectorAll('#content > div:not([hidden]) .quiz'));
  const current =
    quizzes.find((q) => q.contains(doc.activeElement)) ??
    quizzes.find((q) => q.querySelector('.bad')) ??
    quizzes[0];
  if (current?.querySelector('.bad')) return 'retry';
  if (
    current?.querySelector('.ok') &&
    current.querySelector('.result')?.textContent?.includes('Отлично')
  )
    return 'success';
  if (quizzes.length === 2 && current === quizzes[1]) return 'second';
  return '';
}
export function activity(path: string) {
  const frame = path.startsWith('/lesson/')
    ? document.querySelector<HTMLIFrameElement>('main iframe[src*="interactive/"]')
    : null;
  const doc = frame?.contentDocument ?? document;
  const tabs = doc.querySelectorAll(
    frame ? 'nav button,button[data-task]' : '.practice-steps button,.irv-tabs button',
  );
  const step =
    path === '/lesson/present-simple-01'
      ? visibleCard(doc)
      : Array.from(tabs).findIndex((b) =>
          b.matches('.active,.on,.is-active,[aria-current=step],[aria-current=page]'),
        );
  const detail = path === '/lesson/tori-city-home' ? detailForCity(doc, step) : '';
  return {
    step,
    key: path + '|' + step + '|' + detail,
    lines: prompts(path, step, detail),
    busy:
      document.hidden ||
      paused(document) ||
      (doc !== document && paused(doc)) ||
      Boolean(frame && (!frame.contentDocument || doc.readyState === 'loading')),
  };
}
