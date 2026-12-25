import { LessonImageViewer } from './LessonImageViewer';
import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import './LessonViewport.css';

export function LessonViewport({ children, embedded }: PropsWithChildren<{ embedded: boolean }>) {
  const panel = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'normal' | 'native' | 'window'>('normal');
  const expanded = mode !== 'normal';

  useEffect(() => {
    const element = panel.current;
    function sync() {
      if (document.fullscreenElement === element) setMode('native');
      else if (!document.fullscreenElement)
        setMode((current) => (current === 'native' ? 'normal' : current));
    }
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  useEffect(() => {
    if (mode !== 'window') return;
    const frame = panel.current?.querySelector('iframe');
    let inner: Document | null = null;
    function escape(event: KeyboardEvent) {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !(event.target as Element)?.ownerDocument?.querySelector('dialog[open]')
      )
        setMode('normal');
    }
    function listen() {
      inner?.removeEventListener('keydown', escape);
      inner = frame?.contentDocument ?? null;
      inner?.addEventListener('keydown', escape);
    }
    listen();
    frame?.addEventListener('load', listen);
    document.addEventListener('keydown', escape);
    return () => {
      frame?.removeEventListener('load', listen);
      inner?.removeEventListener('keydown', escape);
      document.removeEventListener('keydown', escape);
    };
  }, [mode]);

  async function toggle() {
    const element = panel.current;
    if (!element) return;
    if (document.fullscreenElement === element) {
      await document.exitFullscreen();
    } else if (expanded) {
      setMode('normal');
    } else {
      try {
        await element.requestFullscreen();
      } catch {
        setMode('window');
      }
    }
  }

  return (
    <div ref={panel} className="lesson-viewport" data-expanded={expanded} data-embedded={embedded}>
      <div className="lesson-viewport-tools">
        <button
          type="button"
          aria-pressed={expanded}
          onClick={toggle}
          title={expanded ? 'Свернуть (Esc)' : 'Показать только урок'}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d={
                expanded
                  ? 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6'
                  : 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6'
              }
            />
          </svg>
          {expanded ? 'Свернуть' : 'На весь экран'}
        </button>
      </div>
      {children}
      <LessonImageViewer panel={panel} />
    </div>
  );
}
