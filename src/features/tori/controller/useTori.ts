import { useEffect, useRef, useState } from 'react';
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
function currentStep() {
  const tabs = Array.from(document.querySelectorAll('.practice-steps button'));
  if (tabs.length) return tabs.findIndex((t) => t.classList.contains('active'));
  const frame = document.querySelector<HTMLIFrameElement>('iframe[src*="interactive/tori/"]');
  const buttons = frame?.contentDocument?.querySelectorAll('nav button');
  return buttons ? Array.from(buttons).findIndex((b) => b.classList.contains('on')) : 0;
}
export function useTori() {
  const { pathname } = useLocation();
  const lesson = pathname.startsWith('/lesson/');
  const [quiet, setQuiet] = useState(quietMode);
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [bubble, setBubble] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<(Reply & { question: string })[]>([]);
  const [compact, setCompact] = useState(false);
  const [still, setStill] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const greeted = useRef(new Set<string>());
  const previous = useRef(pathname);
  const greeting = lesson
    ? 'Нужна помощь с заданием? Жми «Подсказка». Ещё я могу перевести слово или найти правило.'
    : 'Привет! Я Тори. Что ищем сегодня? Напиши тему, название урока или слово для перевода.';
  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }
  function toggleQuiet() {
    setQuiet(!quiet);
    try {
      localStorage.setItem(preference, quiet ? 'no' : 'yes');
    } catch {
      /* Keep the setting for this visit. */
    }
  }
  function send(raw: string) {
    const question = raw.trim();
    if (!question) return;
    setMessages((old) => [
      ...old.slice(-11),
      { question, ...answer(question, pathname, currentStep()) },
    ]);
    setDraft('');
    field.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (previous.current !== pathname) {
      setOpen(false);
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
  }, [open]);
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
    if (open || quiet || compact) return;
    let hide = 0,
      stop = 0;
    function say(text: string) {
      setBubble(text);
      hide = window.setTimeout(() => setBubble(''), 4400);
    }
    const hello = window.setTimeout(() => {
      if (document.hidden || greeted.current.has(lesson ? pathname : 'home')) return;
      greeted.current.add(lesson ? pathname : 'home');
      say(lesson ? 'Нужна подсказка?' : 'Привет! Я Тори ✦');
    }, 850);
    let turn = 0;
    const travel = window.setInterval(
      () => {
        if (
          document.hidden ||
          still ||
          window.innerWidth < 740 ||
          document.querySelector('dialog[open], [aria-modal=true]') ||
          document.activeElement?.matches('input,textarea,iframe,[contenteditable=true]')
        )
          return;
        setRunning(true);
        stop = window.setTimeout(() => {
          setRunning(false);
          if (!document.hidden) say(['Я тут, если что!', 'Как успехи?', 'Дай пять! ✦'][turn++ % 3]);
        }, 4600);
      },
      lesson ? 125000 : 64000,
    );
    return () => {
      setRunning(false);
      setBubble('');
      clearTimeout(hello);
      clearTimeout(hide);
      clearTimeout(stop);
      clearInterval(travel);
    };
  }, [open, quiet, lesson, compact, still, pathname]);
  return {
    open,
    quiet,
    compact,
    still,
    running,
    bubble,
    greeting,
    draft,
    messages,
    field,
    chat,
    launcher,
    lesson,
    setOpen,
    close,
    toggleQuiet,
    send,
    setDraft,
  };
}
