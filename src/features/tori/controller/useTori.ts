import { cloudClient } from '../../../shared/config/cloud';
import { observeAnswers } from './observeAnswers';
import { activity } from './activity';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { answer, type Reply } from '../lib/answer';

const preference = 'mini-tori-quiet';
function quietMode() {
  try {
    return localStorage.getItem(preference) === 'yes';
  } catch {
    return false;
  }
}
export function useTori(role: 'teacher' | 'student' | null = null) {
  const { pathname } = useLocation();
  const lesson = pathname.startsWith('/lesson/');
  const [quiet, setQuiet] = useState(quietMode);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(false);
  const startX = useRef<number | null>(null);
  const moved = useRef(false);
  const [running, setRunning] = useState(false);
  const [chatClue, setChatClue] = useState('');
  const [feedback, setFeedback] = useState('');
  const [bubble, setBubble] = useState('');
  const [phrase, setPhrase] = useState<number | null>(null);
  const [phrases, setPhrases] = useState<string[]>([]);
  const lastSpeech = useRef({ key: '', time: -Infinity });
  const preview = phrase !== null;
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<(Reply & { question: string })[]>([]);
  const [compact, setCompact] = useState(false);
  const [still, setStill] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const chat = useRef<HTMLDivElement>(null);

  const previous = useRef(pathname);
  const greeting = lesson
    ? 'Нужна помощь с заданием? Жми «Подсказка». Ещё я могу перевести слово или найти правило.'
    : 'Привет! Я Тори. Что ищем сегодня? Напиши тему, название урока или слово для перевода.';
  function beginMove(x: number) {
    moved.current = false;
    startX.current = x;
  }
  function finishMove(x: number) {
    if (startX.current !== null && Math.abs(x - startX.current) > 32) {
      setLeft(x < startX.current);
      moved.current = true;
    }
    startX.current = null;
  }
  function activate(keyboard: boolean) {
    if (!keyboard && moved.current) return;
    if (preview) close();
    else showPhrase();
  }
  function dismiss() {
    setFeedback('');
    setPhrase(null);
    setBubble('');
  }
  function showPhrase() {
    const task = activity(pathname);
    lastSpeech.current = { key: task.key, time: Date.now() };
    setPhrases(task.lines);
    setPhrase((i) => ((i ?? task.lines.indexOf(bubble)) + 1) % task.lines.length);
  }
  function openChat() {
    setChatClue(feedback);
    dismiss();
    setOpen(true);
  }
  const close = useCallback(() => {
    setFeedback('');
    setPhrase(null);
    setBubble('');
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }, []);
  function toggleQuiet() {
    setQuiet(!quiet);
    try {
      localStorage.setItem(preference, quiet ? 'no' : 'yes');
    } catch {
      /* Keep the setting for this visit. */
    }
  }
  const [thinking, setThinking] = useState(false);
  async function askAI() {
    if (!role || thinking) return;
    const free = role === 'teacher' && !!draft.trim();
    const question = free ? draft.trim() : 'Объясни задание иначе';
    const current = activity(pathname);
    const id = pathname.slice(8);
    const job = free
      ? { kind: 'chat', question }
      : {
          kind: 'hint',
          lesson: id.startsWith('practice-') ? 'practice' : id,
          step: Math.max(0, current.step),
        };
    setThinking(true);
    if (free) setDraft('');
    let text = '';
    try {
      const data = await cloudClient.tori(job);
      text = data.text ? 'Тори · ИИ — ' + data.text : 'Попробуй ещё раз.';
    } catch (error) {
      text =
        (error instanceof Error ? error.message : 'ИИ недоступен.') +
        (lesson ? ' ' + (chatClue || current.lines[0]) : '');
    } finally {
      setThinking(false);
    }
    if (previous.current === pathname)
      setMessages((old) => [...old.slice(-11), { question, text, links: [] }]);
  }
  function send(raw: string) {
    const question = raw.trim();
    if (!question) return;
    setMessages((old) => [
      ...old.slice(-11),
      {
        question,
        ...(chatClue && /^(подсказка|помоги|дай ответ|ответ|hint)$/i.test(question)
          ? { text: chatClue, links: [] }
          : answer(question, pathname, Math.max(0, activity(pathname).step))),
      },
    ]);
    setDraft('');
    field.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (previous.current !== pathname) {
      setOpen(false);
      dismiss();
      setDraft('');
      previous.current = pathname;
    }
  }, [pathname]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => setStill(Boolean(media?.matches));
    media?.addEventListener?.('change', update);
    return () => media?.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    if (!open) return;
    field.current?.focus({ preventScroll: true });
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open, close]);
  useEffect(() => {
    if (open && chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [messages, open]);
  useEffect(() => {
    const focused = () =>
      setCompact(
        Boolean(
          document.activeElement?.matches('input,textarea,[contenteditable=true],select,iframe'),
        ) && !open,
      );
    window.addEventListener('focusin', focused);
    window.addEventListener('focusout', focused);
    return () => {
      window.removeEventListener('focusin', focused);
      window.removeEventListener('focusout', focused);
    };
  }, [open]);
  useEffect(() => {
    if (!lesson || quiet || open || preview) return;
    return observeAnswers(pathname, (s) => {
      if (s) {
        lastSpeech.current = { time: Date.now(), key: activity(pathname).key };
        setBubble('');
        setRunning(false);
      }
      setFeedback(s);
    });
  }, [lesson, quiet, open, preview, pathname]);
  useEffect(() => {
    if (!preview && !bubble && !feedback) return;
    function outside(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest('.mini-tori')) dismiss();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    function blurred() {
      if (document.activeElement?.matches('iframe')) dismiss();
    }
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', blurred);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', blurred);
    };
  }, [preview, bubble, feedback, close]);
  useEffect(() => {
    if (open || quiet || preview || feedback || pathname.includes('/login')) return;
    let key = '',
      stable = 0,
      shown = false;
    const turns = new Map<string, number>();
    function clear() {
      if (shown) setBubble('');
      shown = false;
    }
    function tick() {
      const task = activity(pathname);
      const now = Date.now();
      if (task.key !== key || task.busy) {
        key = task.key;
        stable = now;
        clear();
        return;
      }
      const elapsed = now - lastSpeech.current.time;
      if (shown && elapsed >= 8000 && !document.activeElement?.closest('.mt-bubble')) clear();
      if (
        shown ||
        now - stable < 5000 ||
        elapsed < (key === lastSpeech.current.key ? 75000 : 25000)
      )
        return;
      const turn = turns.get(key) ?? 0;
      setBubble(task.lines[turn % task.lines.length]);
      turns.set(key, turn + 1);
      lastSpeech.current = { time: now, key };
      shown = true;
    }
    tick();
    const clock = window.setInterval(tick, 1000);
    const visibility = () => {
      stable = Date.now();
      clear();
    };
    document.addEventListener('visibilitychange', visibility);
    let stop = 0;
    const travel = window.setInterval(
      () => {
        if (still || window.innerWidth < 740 || activity(pathname).busy || shown) return;
        setRunning(true);
        stop = window.setTimeout(() => setRunning(false), 4600);
      },
      lesson ? 125000 : 64000,
    );
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      clearInterval(clock);
      clearInterval(travel);
      clearTimeout(stop);
      setRunning(false);
      setBubble('');
    };
  }, [open, quiet, lesson, preview, still, pathname, feedback]);
  return {
    open,
    quiet,
    compact,
    still,
    running,
    left,
    beginMove,
    finishMove,
    activate,
    bubble: feedback || (phrase === null ? bubble : phrases[phrase]),
    preview,
    showPhrase,
    openChat,
    greeting: chatClue || greeting,
    draft,
    messages,
    field,
    chat,
    launcher,
    lesson,
    close,
    toggleQuiet,
    send,
    role,
    askAI,
    thinking,
    setDraft,
  };
}
