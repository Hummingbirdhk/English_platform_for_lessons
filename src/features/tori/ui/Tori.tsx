import { Link } from 'react-router-dom';
import type { useTori } from '../controller/useTori';
import './tori.css';
const src = import.meta.env.BASE_URL + 'mini-tori/';
export function ToriView({ launcher, field, chat, ...p }: ReturnType<typeof useTori>) {
  const small = p.quiet || p.compact;
  const face = p.still || small ? 'still.png' : p.bubble ? 'wave.gif' : 'idle.gif';
  return (
    <aside className="mini-tori" aria-label="Помощница Тори">
      {p.running && <img className="mt-run" alt="" src={src + 'run.gif'} />}
      <button
        type="button"
        className={'mt-launch' + (small ? ' mt-small' : '') + (p.running ? ' mt-running' : '')}
        ref={launcher}
        aria-label="Спросить Тори"
        aria-expanded={p.open}
        hidden={p.open}
        onClick={() => p.setOpen(true)}
      >
        {p.bubble && !small && <span className="mt-bubble">{p.bubble}</span>}
        <img alt="" src={src + face} />
        <span className="mt-dot" aria-hidden="true">
          ?
        </span>
      </button>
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
                  {m.text}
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
                {q}
              </button>
            ))}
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
            <button type="submit" disabled={!p.draft.trim()} aria-label="Отправить Тори">
              ↑
            </button>
          </form>
          <footer>
            <button type="button" onClick={p.toggleQuiet} aria-pressed={p.quiet}>
              Тихий режим {p.quiet ? 'вкл.' : 'выкл.'}
            </button>
            <span>Поиск по платформе</span>
          </footer>
        </section>
      )}
    </aside>
  );
}
