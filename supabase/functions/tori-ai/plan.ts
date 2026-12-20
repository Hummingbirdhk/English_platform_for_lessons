const lessons = new Set([
  'tori-city-home',
  'tori-feelings',
  'tori-picnic',
  'tori-family-cafe',
  'next-stop',
  'vocabulary-modules-1-2',
  'irregular-verbs-holiday',
  'irregular-verbs-mascot-mystery',
  'spotlight-6-module-3c-hot-wheels',
  'present-simple-01',
  'practice',
]);
type Plan =
  | { kind: 'hint'; lesson: string; step: number }
  | { kind: 'chat'; question: string }
  | { kind: 'card' | 'read' | 'approve'; term: string };
export function plan(body: Record<string, unknown>, teacher: boolean): Plan | null {
  const { kind, lesson, step, question } = body;
  if (
    kind === 'hint' &&
    typeof lesson === 'string' &&
    lessons.has(lesson) &&
    typeof step === 'number' &&
    Number.isInteger(step) &&
    step >= 0 &&
    step < 20
  )
    return { kind, lesson, step };
  if (
    kind === 'chat' &&
    teacher &&
    typeof question === 'string' &&
    question.trim() &&
    question.length <= 600 &&
    !/@|https?:|\d(?:[ -]?\d){6}/i.test(question)
  )
    return { kind, question: question.trim() };
  if (
    (kind === 'read' || (teacher && (kind === 'card' || kind === 'approve'))) &&
    typeof body.term === 'string'
  ) {
    const term = body.term.toLowerCase().trim().replace(/\s+/g, ' ');
    if (term.length <= 80 && /^[a-z][a-z'-]*( [a-z][a-z'-]*){0,7}$/.test(term))
      return { kind, term };
  }
  return null;
}
