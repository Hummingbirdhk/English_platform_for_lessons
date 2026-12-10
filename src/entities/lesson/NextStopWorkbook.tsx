import { useEffect, useRef } from 'react';
import { useTeacherAuth } from '../../features/teacher-auth/teacherAuthStore';
import { cloudClient } from '../../shared/config/cloud';

type WorkbookWindow = Window & { openStudentDraft?: (id: string) => void };

export function NextStopWorkbook() {
  const { studentId, role } = useTeacherAuth();
  const observer = useRef<ResizeObserver | null>(null);
  useEffect(() => () => observer.current?.disconnect(), []);
  return (
    <iframe
      key={studentId ?? role ?? 'guest'}
      title="Next Stop — задания"
      src={import.meta.env.BASE_URL + 'interactive/next-stop/index.html'}
      style={{ width: '100%', border: 0, minHeight: 420, display: 'block' }}
      onLoad={(event) => {
        const frame = event.currentTarget,
          doc = frame.contentDocument;
        if (!doc || !doc.body) return;
        observer.current?.disconnect();
        observer.current = new ResizeObserver(() => {
          frame.style.height = Math.ceil(doc.body.getBoundingClientRect().height + 2) + 'px';
        });
        observer.current.observe(doc.body);
        if (role !== 'student' || !studentId) return;
        (frame.contentWindow as WorkbookWindow | null)?.openStudentDraft?.(studentId);
        const submit = doc.querySelector<HTMLButtonElement>('#submit-work'),
          status = doc.getElementById('receipt');
        if (!submit || !status) return;
        submit.onclick = async () => {
          const answers = Array.from(
            doc.querySelectorAll<HTMLSelectElement>('#read select'),
            (field) => field.value,
          );
          const evidence = doc.querySelector<HTMLTextAreaElement>('#evidence')?.value.trim();
          const message = doc.querySelector<HTMLTextAreaElement>('#message')?.value.trim();
          if (!message || !evidence || answers.length !== 5 || answers.some((value) => !value)) {
            status.textContent =
              'Ответь на пять вопросов в разделе «Чтение», добавь фразу из текста и напиши сообщение Тори.';
            return;
          }
          submit.disabled = true;
          try {
            await cloudClient.upsert('next_stop_homework', 'on_conflict=student_id', {
              student_id: studentId,
              reading_answers: answers,
              evidence,
              message,
            });
            status.textContent =
              'Работа отправлена Виктории. После правок можно отправить ещё раз.';
          } catch {
            status.textContent = 'Не удалось отправить. Проверь интернет и попробуй ещё раз.';
          } finally {
            submit.disabled = false;
          }
        };
      }}
    />
  );
}
