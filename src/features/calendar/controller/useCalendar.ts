import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAllContent } from '../../../content/loadContent';
import { isCloudConfigured } from '../../../shared/config/cloud';
import { browserChanges, readCalendar, writeCalendar } from '../lib/storage';
import { moscowTime, type Session } from '../lib/calendar';

export type Editor = { original?: Session; student: string; day: string; importing?: boolean };
export function useCalendar() {
  const [ids] = useState(() => loadAllContent().students.map((s) => s.id));
  const [rows, setRows] = useState<Session[]>([]);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Session[]>([]);
  const [syncError, setSyncError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [day, setDay] = useState(() => moscowTime().slice(0, 10));
  const generation = useRef(0);
  const busy = useRef(false);
  const accept = useCallback(
    (fresh: Session[]) => {
      setRows(fresh);
      setReady(true);
      setSyncError('');
      if (isCloudConfigured) {
        try {
          setPending(browserChanges(fresh, ids));
        } catch {
          setSyncError('Не удалось прочитать старые данные браузера.');
        }
      }
    },
    [ids],
  );
  const refresh = useCallback(async () => {
    if (busy.current) return;
    const seq = ++generation.current;
    try {
      const fresh = await readCalendar(ids);
      if (seq === generation.current) accept(fresh);
    } catch {
      if (seq === generation.current)
        setSyncError('Не удалось обновить расписание. Проверь подключение.');
    }
  }, [accept, ids]);
  useEffect(() => {
    const initial = window.setTimeout(refresh, 0);
    function reload() {
      if (!document.hidden) void refresh();
    }
    const timer = window.setInterval(reload, 60000);
    window.addEventListener('focus', reload);
    window.addEventListener('online', reload);
    return () => {
      generation.current += 1;
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener('focus', reload);
      window.removeEventListener('online', reload);
    };
  }, [refresh]);
  function open(next: Editor | null) {
    if (!busy.current) {
      setError('');
      setNotice('');
      setEditor(next);
    }
  }
  async function save(changes: Session[], focusDay?: string) {
    if (busy.current || !ready || !changes.length) return;
    busy.current = true;
    generation.current++;
    setSaving(true);
    setError('');
    try {
      const fresh = await writeCalendar(rows, changes);
      accept(fresh);
      if (focusDay) setDay(focusDay);
      setEditor(null);
      setNotice(isCloudConfigured ? 'Сохранено в облаке' : 'Сохранено в браузере');
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(
        message.includes('calendar_overlap')
          ? 'У этого ученика уже есть занятие в это время.'
          : message.includes('calendar_changed')
            ? 'Занятие уже изменилось. Закрой окно и выбери его заново.'
            : 'Изменения не подтверждены. Проверь расписание и подключение.',
      );
    } finally {
      busy.current = false;
      setSaving(false);
      void refresh();
    }
  }
  return {
    rows,
    day,
    setDay,
    ready,
    refresh,
    syncError,
    editor,
    open,
    error,
    save,
    saving,
    notice,
    pending,
    cloud: isCloudConfigured,
  };
}
export type Calendar = ReturnType<typeof useCalendar>;
