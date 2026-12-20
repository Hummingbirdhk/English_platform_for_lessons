import { ToriText } from './ToriText';
import { Link } from 'react-router-dom';
import type { useTori } from '../controller/useTori';
import './tori.css';
const src = import.meta.env.BASE_URL + 'mini-tori/';
export function ToriView({ launcher, field, chat, ...p }: ReturnType<typeof useTori>) {
  const small = p.quiet || p.compact;
  const face = p.still ? 'still.png' : p.bubble ? 'wave.gif' : p.quiet ? 'still.png' : 'idle.gif';
  return (
    <aside
      className={p.left && !p.open ? 'mini-tori mt-left' : 'mini-tori'}
      aria-label="Помощница Тори"
    >
      {!p.open && (
        <>
          <button
            type="button"
            className={'mt-launch' + (small ? ' mt-small' : '') + (p.running ? ' mt-running' : '')}
            ref={launcher}
            aria-label="Спросить Тори"
            aria-expanded={Boolean(p.bubble)}
            aria-controls={p.bubble ? 'mt-speech' : undefined}
            title="Нажми для подсказки или потяни в другой угол"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              p.beginMove(e.clientX);
            }}
            onPointerUp={(e) => p.finishMove(e.clientX)}
            onClick={(e) => p.activate(e.detail === 0)}
          >
            <img
              alt=""
              className={p.running ? 'mt-run' : undefined}
              src={src + (p.running ? 'run.gif' : face)}
            />
          </button>
          {p.bubble && (
            <div className="mt-bubble" id="mt-speech">
              <p aria-live="polite">{p.bubble}</p>
              <div>
                <button type="button" className="mt-start" onClick={p.openChat}>
                  Открыть чат
                </button>
                <button
                  type="button"
                  className="mt-next"
                  aria-label="Ещё фраза"
                  title="Ещё фраза"
                  onClick={p.showPhrase}
                >
                  ↻
                </button>
              </div>
              <button
                type="button"
                className="mt-dismiss"
                aria-label="Скрыть реплику"
                onClick={p.close}
              >
                ×
              </button>
            </div>
          )}
        </>
      )}
      {p.open && (
        <section role="dialog" aria-label="Чат с Тори" className="mt-panel">
          <header>
            <span className="mt-avatar">
              <img
                alt=""
                key={p.messages.length}
                src={
                  src +
                  (p.still || p.quiet ? 'still.png' : p.messages.length ? 'jump.gif' : 'wave.gif')
                }
              />
            </span>
            <div>
              <strong>
                Тори <i>✦</i>
              </strong>
              <small>English with Victoria</small>
            </div>
            <button type="button" className="mt-close" aria-label="Закрыть чат" onClick={p.close}>
              ×
            </button>
          </header>
          <div className="mt-log" role="log" ref={chat} aria-live="polite">
            <div className="mt-reply">{p.greeting}</div>
            {p.messages.map((m, i) => (
              <div key={i}>
                <div className="mt-mine">{m.question}</div>
                <div className="mt-reply">
                  <ToriText text={m.text} />
                  {m.links.map((l) => (
                    <Link key={l.to} to={l.to} onClick={p.close}>
                      {l.title} <span>↗</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-actions">
            {[
              p.lesson ? 'Подсказка' : 'Найти урок',
              'Словарь',
              p.lesson ? 'Грамматика' : 'Что почитать?',
            ].map((q) => (
              <button type="button" key={q} onClick={() => p.send(q)}>
                {p.role && q === 'Подсказка' ? 'Быстрая подсказка' : q}
              </button>
            ))}
            {p.role && (p.lesson || p.role === 'teacher') && (
              <button
                type="button"
                disabled={p.thinking || (!p.lesson && !p.draft.trim())}
                onClick={p.askAI}
              >
                {p.thinking
                  ? 'Думаю…'
                  : p.role === 'teacher' && p.draft.trim()
                    ? 'Спросить Тори'
                    : p.lesson
                      ? 'Подсказка от Тори'
                      : 'Спросить Тори'}
              </button>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              p.send(p.draft);
            }}
          >
            <input
              ref={field}
              value={p.draft}
              maxLength={160}
              autoComplete="off"
              aria-label="Сообщение для Тори"
              placeholder="Спроси меня…"
              onChange={(e) => p.setDraft(e.target.value)}
            />
            <button
              type="submit"
              disabled={!p.draft.trim()}
              aria-label={p.role === 'teacher' ? 'Поиск по платформе' : 'Отправить Тори'}
              title={p.role === 'teacher' ? 'Поиск по платформе' : undefined}
            >
              ↑
            </button>
          </form>
          <footer>
            <button type="button" onClick={p.toggleQuiet} aria-pressed={p.quiet}>
              Тихий режим {p.quiet ? 'вкл.' : 'выкл.'}
            </button>
            <span>{p.role === 'teacher' ? 'Пиши без личных данных' : 'Поиск по платформе'}</span>
          </footer>
        </section>
      )}
    </aside>
  );
}
