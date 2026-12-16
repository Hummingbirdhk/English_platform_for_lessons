import { loadAllContent } from '../../../content/loadContent';
import { readingTexts } from '../../../content/reading/readingTexts';
import feelings from './feelings.json';

type Destination = { title: string; to: string };
export type Reply = { text: string; links: Destination[] };
const { lessons, materials } = loadAllContent();
const mood = '/lesson/tori-feelings';
const dictionary = { title: 'Словарь', to: '/dictionary' };
const library = { title: 'Библиотека текстов', to: '/reading' };
const courses = { title: 'Все уроки', to: '/lessons' };
const rules = { title: 'Материалы', to: '/materials' };
const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim();
const reply = (text: string, ...links: Destination[]): Reply => ({ text, links });
const tips = [
  'Начни с I feel … because … Назови одну причину, а потом спроси партнёра «What about you?»',
  'Сначала опиши то, что видишь. Для догадки добавь Maybe … или I think …',
  'Закрой перевод, прочитай пример и подставь в него ситуацию из своей жизни.',
  'Что произошло с героем? Найди в ситуации одну деталь, которая выдаёт его настроение.',
  'Сначала послушай разговор целиком. Во второй раз лови имена и слова после but.',
  'После look, sound, feel и seem для описания состояния нужно прилагательное. Сравни «You sound tired» и «You speak quietly».',
  'Сначала отреагируй на новость, потом задай вопрос. Например, «What a relief! How did you find out?»',
  'Сначала предложи, как мне помочь. Потом прочитай мою новую просьбу и предложи конкретное действие. Начни с You could … или I’ll …',
  'Откажи мягко. Начни с I’d love to, but … и предложи другое время.',
  'Покажи смену настроения тремя фразами. At first I felt … Then … In the end …',
];
const practice = [
  'Привычка или действие прямо сейчас? I walk to school every day. Today I’m taking the bus.',
  'Опиши маршрут от дома. Для места пригодятся next to и opposite, для движения — past и across.',
  'Можно посчитать поштучно? Тогда спроси How many …? Для количества воды или риса используй How much …?',
  'В рассказе о вчерашнем дне проверь вторую форму глагола. После did возвращай первую.',
  'Сравни совет You should rest и обязательное правило You must wear a helmet.',
  'Для опыта без точной даты подойдёт I’ve tried it. Если названо время в прошлом — I tried it yesterday.',
  'Реальный шанс — If it rains, I’ll stay in. Воображаемая ситуация — If I had wings, I’d fly.',
  'Уже договорились? I’m meeting Sam tomorrow. Решение прямо сейчас? I’ll call him.',
  'После enjoy ставим форму на -ing, после want — to и глагол. Попробуй сказать обе фразы про друзей.',
  'В новости важнее событие? Начни с предмета, затем добавь be и третью форму. The bridge was opened yesterday.',
];
function hint(path: string, step: number) {
  const id = path.split('/')[2];
  if (path === mood) return reply(tips[step] ?? tips[0]);
  if (path.startsWith('/lesson/practice-') && step === 4)
    return reply(
      'Прочитай вопросы до текста. Подчеркни ключевое слово в каждом и найди в тексте ту же мысль другими словами.',
    );
  if (path.startsWith('/lesson/practice-') && step === 5)
    return reply(
      'Сначала послушай ради общего смысла. Во второй раз сосредоточься на именах, числах и отрицаниях.',
    );
  if (path.startsWith('/lesson/practice-'))
    return reply(practice[Number(id.slice(-2)) - 1] ?? 'Назови тему урока.', dictionary);
  if (path.includes('irregular-verbs'))
    return reply(
      'В утверждении нужна вторая форма. В вопросе прошедшее время уже показывает did. Сравни He went home и Did he go home?',
      { title: 'Неправильные глаголы', to: '/materials/grammar-past-simple-irregular' },
    );
  if (path.includes('hot-wheels'))
    return reply(
      'Кого или что описываешь? Who относится к человеку, which — к предмету, whose показывает принадлежность.',
    );
  if (path.includes('next-stop'))
    return reply(
      'Расписание — The train leaves at six. Договорённость — I’m meeting Jo. Намерение — I’m going to travel.',
      { title: 'Travel Word Bank', to: '/materials/next-stop-travel' },
    );
  if (path.includes('present-simple-01'))
    return reply(
      'После he, she, it добавь -s или -es. В вопросе с does оставь глагол без окончания. Does he play?',
    );
  if (path.startsWith('/reading'))
    return reply(
      'Прочитай первый абзац. Кто герой и чего он хочет? Теперь найди деталь, которая меняет его планы.',
      library,
    );
  const m = materials.find((x) => x.id === id);
  if (m?.type === 'grammar') return reply(m.explanation.ru + '\n' + m.forms[0].examples[0].en);
  if (m?.type === 'vocabulary' || path === '/dictionary' || id === 'vocabulary-modules-1-2')
    return reply(
      'Выбери три слова и составь с ними одну смешную историю. А если забудешь перевод, напиши мне слово.',
    );
  return reply(
    'Напиши тему, например «прошедшее время», или пришли слово для перевода. В уроке нажми «Подсказка», и я помогу начать.',
    courses,
    dictionary,
  );
}
const aliases: [RegExp, string][] = [
  [/путеше|поездк|каникул/, 'travel'],
  [/настроен|эмоци|чувств/, 'feelings'],
  [/неправильн/, 'irregular verbs'],
  [/прошедш|паст симпл/, 'past simple'],
  [/презент симпл|настоящ.*прост/, 'present simple'],
  [/презент конт/, 'present continuous'],
  [/будущ/, 'future'],
  [/артикл/, 'articles'],
  [/предлог/, 'prepositions'],
  [/распоряд|режим дня/, 'daily routine'],
  [/професси|работ/, 'jobs'],
  [/еду|еда|питан/, 'food'],
  [/спорт|гонк/, 'wheels'],
  [/город/, 'city'],
  [/здоров/, 'health'],
  [/дружб|друз/, 'friendship'],
  [/животн/, 'animals'],
  [/школ/, 'school'],
  [/сравнен/, 'comparatives'],
  [/хобби/, 'hobbies'],
  [/погод/, 'weather'],
  [/семь[яию]/, 'family'],
];
const words = feelings
  .map(([term, translation, example]) => ({
    term,
    translation,
    example,
    link: { title: 'Tori’s Mood Club', to: mood },
  }))
  .concat(
    materials.flatMap((m) =>
      m.type === 'vocabulary'
        ? m.items.map((w) => ({
            term: w.term,
            translation: w.translation,
            example: w.example?.en ?? '',
            link: { title: m.title, to: '/materials/' + m.id },
          }))
        : [],
    ),
  );
const entries = [
  ...lessons.map((l) => ({ title: l.title, to: '/lesson/' + l.id, extra: l.topic, tip: l.topic })),
  ...materials.map((m) => ({
    title: m.title,
    to: '/materials/' + m.id,
    extra: [m.topic, ...m.tags].join(' '),
    tip:
      m.type === 'grammar'
        ? m.explanation.ru + '\n' + m.forms[0].examples[0].en
        : m.type === 'vocabulary'
          ? 'Попробуй эти слова — ' +
            m.items
              .slice(0, 3)
              .map((w) => w.term)
              .join(', ') +
            '.'
          : m.summary,
  })),
  ...readingTexts.map((t) => ({
    title: t.title,
    to: '/reading/' + t.id,
    extra: t.genre,
    tip: t.questions[0],
  })),
];
export function answer(input: string, path: string, step = 0): Reply {
  const q = clean(input);
  if (/^(привет|хай|hello|hi|hey|как дела|здравствуй)$/.test(q))
    return reply(
      'Hey! 💜 Я Тори. Что сегодня разберём? Могу найти урок, объяснить правило или перевести слово.',
      courses,
      dictionary,
    );
  if (
    /подсказ|помоги|что делать|как начать|не понимаю|дай совет|^hint$/.test(q) &&
    q.split(' ').length <= 3
  )
    return hint(path, step);
  if (/^(словарь|dictionary|где словарь|перевод)$/.test(q))
    return reply('Напиши слово по-английски или по-русски, например «без сил».', dictionary);
  if (/^(урок|уроки|найти урок|все уроки|lessons)$/.test(q))
    return reply(
      'Что тебе интересно? Напиши тему или выбери один из уроков.',
      courses,
      { title: 'Feelings', to: mood },
      { title: 'Next Stop', to: '/lesson/next-stop' },
    );
  if (/^(что почитать|чтение|библиотека|reading|тексты)$/.test(q))
    return reply(
      'Выбери рассказ. Попробуй предсказать финал по заголовку.',
      library,
      ...entries.filter((x) => x.to.startsWith('/reading/')).slice(0, 2),
    );
  if (/^(грамматика|правила|материалы|grammar)$/.test(q))
    return reply('Напиши название темы, например Present Perfect. Покажу правило и пример.', rules);
  if (/^(спасибо|thanks|thank you)/.test(q)) return reply('Anytime! ✦');
  const phrase = q
    .replace(/^(тори |tori )?/, '')
    .replace(
      /^(как (будет |сказать |перевести )?(по английски |на английском |по русски )?|переведи |перевод |что значит |что такое |translate |объясни |найди |покажи )/,
      '',
    )
    .replace(/ (по английски|на английском|по русски|на русский|перевод)$/, '')
    .trim();
  const word = words.find((w) => [clean(w.term), clean(w.translation)].includes(phrase));
  const lesson = /урок|lesson/.test(q);
  const key =
    aliases.find(([pattern]) => pattern.test(phrase))?.[1] ??
    phrase.replace(
      /^(урок[иа]? |lesson |правило |материалы? |слова |текст )?(по теме |на тему |про |по |о )?/,
      '',
    );
  const tokens = key.split(' ').filter(Boolean);
  const matches = entries
    .map((e) => {
      const title = clean(e.title),
        full = title + ' ' + clean(e.extra);
      const score =
        title === key
          ? 100
          : title.includes(key)
            ? 60
            : full.includes(key)
              ? 35
              : tokens.length > 1 && tokens.every((t) => full.split(' ').includes(t))
                ? 20
                : 0;
      return {
        ...e,
        score:
          score && key.length >= 2
            ? score + (e.to.startsWith('/lesson/') ? (lesson ? 120 : 5) : 0)
            : 0,
      };
    })
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score);
  const first = matches[0];
  if (
    word &&
    !lesson &&
    (!first || /перев|как |значит|translate/.test(q) || !first.to.includes('grammar-'))
  )
    return reply(
      word.term + ' — ' + word.translation + (word.example ? '\n' + word.example : ''),
      word.link,
    );
  if (first) return reply(first.tip, ...matches.slice(0, 3));
  return reply(
    'Не нашла точного совпадения. Попробуй написать одно слово или название темы, например «артикли» или «Past Simple».',
    dictionary,
    courses,
  );
}
