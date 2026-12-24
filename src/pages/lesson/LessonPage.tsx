import { Result } from 'antd';
import { useParams } from 'react-router-dom';
import { loadAllContent } from '../../content/loadContent';
import { LessonRenderer } from '../../entities/lesson/LessonRenderer';
import { StudentAssignmentBar } from '../../features/student-workspace/StudentAssignmentBar';
import { PracticeLesson } from './PracticeLesson';
import { IrregularVerbsLesson } from './IrregularVerbsLesson';
import { HotWheelsLesson } from './HotWheelsLesson';
import { PastSimpleDetectiveLesson } from './PastSimpleDetectiveLesson';

export function LessonPage() {
  const { lessonId } = useParams();
  const content = loadAllContent();
  const lesson = content.lessons.find((item) => item.id === lessonId);

  if (lessonId?.startsWith('practice-')) return <PracticeLesson />;
  if (lessonId === 'irregular-verbs-mascot-mystery')
    return (
      <>
        <main className="page-shell lesson-assignment-shell">
          <StudentAssignmentBar mode="lesson" itemId={lessonId} />
        </main>
        <PastSimpleDetectiveLesson />
      </>
    );
  if (lessonId === 'spotlight-6-module-3c-hot-wheels')
    return (
      <>
        <main className="page-shell lesson-assignment-shell">
          <StudentAssignmentBar mode="lesson" itemId={lessonId} />
        </main>
        <HotWheelsLesson />
      </>
    );
  if (lessonId === 'irregular-verbs-holiday')
    return (
      <>
        <main className="page-shell lesson-assignment-shell">
          <StudentAssignmentBar mode="lesson" itemId={lessonId} />
        </main>
        <IrregularVerbsLesson />
      </>
    );

  if (!lesson) {
    return (
      <main className="page-shell">
        <Result
          status="404"
          title="Lesson not found"
          subTitle="Please return to the lesson list."
        />
      </main>
    );
  }

  const firstSection = lesson.sections[0];
  if (
    [
      'tori-feelings',
      'tori-feelings-2',
      'vlog-club',
      'christmas-mission',
      'tori-family-cafe',
      'tori-family-market',
      'tori-picnic',
      'tori-city-home',
    ].includes(lesson.id) &&
    firstSection?.type === 'embed'
  ) {
    return (
      <main
        style={{
          position: 'relative',
          maxWidth: lesson.id === 'christmas-mission' ? '100%' : 1360,
          margin: '0 auto',
        }}
      >
        <iframe
          src={firstSection.src}
          title={firstSection.title}
          style={{
            display: 'block',
            width: '100%',
            height: lesson.id === 'christmas-mission' ? 'max(420px, calc(100dvh - 100px))' : 820,
            border: 0,
            scrollMarginTop: 100,
          }}
        />
        <StudentAssignmentBar mode="lesson" itemId={lesson.id} />
      </main>
    );
  }

  return (
    <>
      <main className="page-shell lesson-assignment-shell">
        <StudentAssignmentBar mode="lesson" itemId={lesson.id} />
      </main>
      <LessonRenderer lesson={lesson} exercises={content.exercises} materials={content.materials} />
    </>
  );
}
