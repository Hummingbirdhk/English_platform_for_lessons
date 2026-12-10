import { useEffect, useState } from 'react';
import { cloudClient, isCloudConfigured } from '../../shared/config/cloud';

type Homework = { reading_answers: string[]; evidence: string; message: string };
export function NextStopHomework({ studentId }: { studentId: string }) {
  const [work, setWork] = useState<Homework | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!isCloudConfigured) return;
    let active = true;
    void cloudClient
      .select<Homework[]>(
        'next_stop_homework',
        'select=reading_answers,evidence,message&student_id=eq.' + encodeURIComponent(studentId),
      )
      .then((rows) => {
        if (active) setWork(rows[0] ?? null);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [studentId]);
  if (failed) return <p role="status">Не удалось загрузить работу Next Stop.</p>;
  if (!work) return null;
  return (
    <section className="student-panel">
      <h3>Next Stop · Домашняя работа</h3>
      <h4>The city under the trees</h4>
      <ol>
        {work.reading_answers.map((answer, i) => (
          <li key={i}>{answer}</li>
        ))}
      </ol>
      <p>{work.evidence}</p>
      <h4>Your dream vacation</h4>
      <p style={{ whiteSpace: 'pre-wrap' }}>{work.message}</p>
    </section>
  );
}
