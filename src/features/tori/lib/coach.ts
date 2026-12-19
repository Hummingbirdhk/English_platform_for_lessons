// Nearest-neighbour classifier. Training pairs are authored examples, never learner data.
const examples = {
  independent: [
    'your|yours',
    'her|hers',
    'their|theirs',
    'our|ours',
    'my bag|mine',
    'her car|hers',
  ],
  before: ['yours|your', 'mine|my', 'theirs|their', 'ours|our', 'hers|her'],
  owner: ['our|your', 'his|my', 'their|her', 'yours|ours', 'mine|theirs', 'hers|his'],
  apostrophe: [
    "girls|girl's",
    "dogs|dogs'",
    "kates|kate's",
    "childrens|children's",
    "cat|cat's",
    "jane|jane's",
  ],
  plural: ["cat's|cats'", "cats'|cat's", "girls's|girls'", "sister's|sisters'", "boys|boys'"],
  contraction: ["it's|its", "who's|whose", "its|it's", "whose|who's"],
  extra: ["your's|yours", "her's|hers", "their's|theirs", "our's|ours"],
  irregular: [
    'runned|ran',
    'buyed|bought',
    'taked|took',
    'comed|came',
    'sended|sent',
    'writed|wrote',
    'bringed|brought',
  ],
  agreement: [
    'is|are',
    'am|is',
    'are|am',
    'were|was',
    'has|have',
    'does|do',
    'was|were',
    'go|goes',
    'walks|walk',
  ],
  spelling: [
    'librery|library',
    'frist|first',
    'hous|house',
    'swiming|swimming',
    'wich|which',
    'pley|play',
    'becaus|because',
    'whent|went',
  ],
  wordOrder: ['up wake|wake up', 'she does|does she', 'to go school|go to school'],
  form: [
    'went|go',
    'taking|take',
    'buy|bought',
    'eat|ate',
    'did went|went',
    'gone|went',
    'going|go',
    'write|wrote',
    'play|playing',
  ],
  other: [
    'green|blue',
    'under|near',
    'bookshop|bank',
    'text|film',
    'watch|visit',
    'tea|bread',
    'abc|house',
    'they|ours',
    'you|her',
  ],
};
type Label = keyof typeof examples;
export const clean = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[‘’]/g, "'")
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ');
const dependent = ['my', 'your', 'his', 'her', 'our', 'their', 'its'],
  alone = ['mine', 'yours', 'his', 'hers', 'ours', 'theirs'];
const possessive = (s: string) => dependent.includes(s) || alone.includes(s);
const verbs =
  'go went gone take took taken come came run ran buy bought bring brought write wrote written see saw seen eat ate eaten get got have had make made know knew find found begin began begun do did done give gave given drink drank drunk wake woke leave left feel felt hear heard break broke speak spoke choose chose meet met send sent say said tell told'.split(
    ' ',
  );
function features(a: string, b: string) {
  const head = a.split(' ')[0];
  const stripped = (s: string) => s.replace(/'/g, '');
  const pos = (s: string) => Math.max(dependent.indexOf(s), alone.indexOf(s));
  const aux = (s: string) => /^(am|is|are|was|were|has|have|do|does)$/.test(s);
  const sorted = (s: string) => s.split(' ').sort().join(' ');
  const family = (s: string) => /^(its|it's|whose|who's)$/.test(s);
  const sameRoot = (x: string, y: string) => x === y + 's' || x === y + 'es';
  return [
    dependent.includes(head),
    alone.includes(head),
    dependent.includes(b),
    alone.includes(b),
    pos(head) >= 0 && pos(head) === pos(b),
    a.includes("'"),
    b.includes("'"),
    b.endsWith("s'"),
    a.endsWith("s'"),
    stripped(a) === stripped(b),
    family(a) && family(b),
    a.endsWith('ed'),
    verbs.includes(b),
    verbs.includes(a),
    aux(a) && aux(b),
    sameRoot(a, b) || sameRoot(b, a),
    sorted(a) === sorted(b),
    a.endsWith('ing') || b.endsWith('ing'),
    a.includes(' '),
    b.includes(' '),
    a[0] === b[0],
  ];
}
const samples = (Object.keys(examples) as Label[]).flatMap((label) =>
  examples[label].map((pair) => {
    const [x, y] = pair.split('|');
    return { label, vector: features(x, y) };
  }),
);
const weights = [3, 3, 4, 4, 6, 3, 5, 7, 5, 2, 18, 9, 5, 4, 15, 12, 16, 8, 1, 1, 1];
function closeSpelling(a: string, b: string) {
  if (Math.min(a.length, b.length) < 3 || Math.abs(a.length - b.length) > 1) return false;
  const i = [...a].findIndex((c, j) => c !== b[j]);
  if (i === -1) return true;
  return (
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export function predict(raw: string, key: string): Label {
  const a = clean(raw),
    b = clean(key);
  if (!a || !b || a === b) return 'other';
  const v = features(a, b);
  const neighbours = samples
    .map(({ label, vector }) => ({
      label,
      d: vector.reduce((n, x, i) => n + (v[i] === x ? 0 : weights[i]), 0),
    }))
    .sort((x, y) => x.d - y.d)
    .slice(0, 5);
  const votes = new Map<Label, number>();
  for (const { label, d } of neighbours)
    votes.set(label, (votes.get(label) ?? 0) + 1 / (1 + d) ** 2);
  const [best, runnerUp] = [...votes].sort((x, y) => y[1] - x[1]);
  const label = best[0];
  if (label === 'spelling' || label === 'other') return closeSpelling(a, b) ? 'spelling' : 'other';
  if (neighbours[0].d > 5 || (runnerUp?.[1] ?? 0) >= best[1] * 0.85) return 'other';
  if (label === 'contraction' && !v[10]) return 'other';
  if (label === 'plural' && !a.endsWith("s'") && !b.endsWith("s'")) return 'apostrophe';
  if (label === 'agreement' && !v[14] && !v[15]) return 'other';
  if (label === 'irregular' && !(a.endsWith('ed') && verbs.includes(b))) return 'other';
  if (['before', 'independent', 'owner', 'extra'].includes(label) && !possessive(b)) return 'other';
  if (label === 'form' && closeSpelling(a, b) && !verbs.includes(a)) return 'spelling';
  return label;
}
const hints: Record<Label, [string, string]> = {
  independent: [
    'После пропуска есть существительное или предмет уже назван?',
    'Здесь одно слово заменяет и владельца, и предмет. Попробуй убрать повтор.',
  ],
  before: [
    'Посмотри сразу за пропуск. Там назван сам предмет?',
    'Перед существительным нужна зависимая притяжательная форма. Сравни две колонки в таблице.',
  ],
  owner: [
    'Кому принадлежит вещь? Найди владельца в первой части.',
    'Выбирай форму по владельцу, даже если вещей несколько.',
  ],
  apostrophe: [
    'Кто владелец? Проверь, где нужен апостроф.',
    'Для одного владельца обычно добавляют апостроф и s. Проверь окончание имени.',
  ],
  plural: [
    'Сколько владельцев? Проверь, где стоит апостроф.',
    'Если множественное число уже заканчивается на s, апостроф ставят после этой буквы.',
  ],
  contraction: [
    'Ты показываешь принадлежность или сокращаешь два слова?',
    'Попробуй раскрыть сокращение. Если смысл теряется, проверь притяжательную форму.',
  ],
  extra: [
    'Здесь имя владельца или местоимение? Проверь апостроф.',
    'У самостоятельных притяжательных местоимений нет апострофа.',
  ],
  irregular: [
    'Похоже, ты добавил окончание к неправильному глаголу. Какая форма нужна?',
    'Вспомни вторую форму из таблицы. У таких глаголов прошедшее время образуется по-разному.',
  ],
  agreement: [
    'Найди подлежащее. Сколько человек или предметов выполняют действие?',
    'Проверь лицо и число подлежащего, затем согласуй с ним глагол.',
  ],
  spelling: [
    'Смысл близок. Проверь написание по буквам.',
    'По очереди сравни начало, середину и конец слова. Нет ли лишней или пропущенной буквы?',
  ],
  wordOrder: [
    'Все слова на месте. Проверь их порядок.',
    'Найди главное слово и вспомни, какие слова идут до и после него.',
  ],
  form: [
    'Проверь форму глагола. Есть ли рядом вспомогательный глагол?',
    'Найди указатель времени. Подумай, какое слово в предложении уже показывает время.',
  ],
  other: [
    'Перечитай задание и найди ключевое слово.',
    'Попробуй исключить неподходящие варианты и объяснить свой выбор.',
  ],
};
const grammar = [
  'Сравни привычку и действие прямо сейчас. Найди подсказку о времени.',
  'Посчитай предметы, о которых говорится. Они в единственном или множественном числе?',
  'Можно ли посчитать предметы по одному? Проверь также тип предложения.',
  'Когда это произошло? Проверь форму прошедшего времени.',
  'Это совет, запрет или обязанность? Какой смысл нужен здесь?',
  'Посмотри, что стоит рядом с пропуском. Действие уже завершилось или ещё нет?',
  'Найди условие и результат. В какой части стоит пропуск?',
  'Это расписание, договорённость или прогноз по тому, что ты видишь?',
  'Какое слово стоит перед пропуском? От него зависит форма следующего глагола.',
  'Кто выполняет действие? Если предмет принимает действие, проверь пассивный залог.',
];
const listening = [
  'Что беспокоит первого собеседника?',
  'Девушка хочет потренироваться. Какое место она ищет?',
  'Различай исходную просьбу и предложенную замену.',
];
const details = [
  'Послушай первое указание после выхода из здания.',
  'Какой магазин упоминают на углу?',
  'Где ударение в номере автобуса?',
  'На какую сторону нужно повернуть в конце дороги?',
  'Что находится перед остановкой или за ней?',
  'Послушай название главной улицы.',
  'В какой части города она находится?',
  'В конце описания говорится о товарах или о состоянии магазина?',
];
export type Attempt = {
  id: string;
  location: string;
  value: string;
  key: string;
  index: number;
  group: number;
  kind: 'gap' | 'choice' | 'map' | 'text' | 'meaning';
};
export function clue(path: string, step: number, item: Attempt, retry: boolean, fallback: string) {
  const { index, group, kind } = item;
  const label = kind === 'gap' ? predict(item.value, item.key) : 'other';
  if (label !== 'other') return hints[label][+retry];
  if (path.includes('hot-wheels') && step === 1) {
    const choices = item.value.split(' / ');
    if (choices.every((word) => item.key.split(' / ').includes(word)))
      return 'Ты выбрал подходящий вариант. Можно ли здесь отметить ещё один?';
    return item.key === 'whose'
      ? 'Есть ли здесь связь между владельцем и предметом?'
      : 'Найди слово перед пропуском. Оно обозначает человека или предмет?';
  }
  if (path.includes('irregular-verbs') && step === 1 && verbs.includes(clean(item.value)))
    return retry
      ? 'Если вспомогательный глагол уже показывает прошлое, проверь форму основного глагола.'
      : 'Найди слово, которое уже показывает прошедшее время. Есть ли оно здесь?';
  if (path.endsWith('tori-family-cafe') && step === 5)
    return retry
      ? 'Посчитай героев и вспомни форму глагола для этого числа.'
      : 'Здесь речь об одном герое или о нескольких?';
  if (path.endsWith('tori-feelings') && step === 5)
    return 'Ты описываешь состояние или сравниваешь с чем-то? Посмотри на слово после глагола.';
  if (path.endsWith('present-simple-01'))
    return 'Найди подлежащее. Как изменится глагол, если заменить его на he или she?';
  if (path.endsWith('/tori-city-home')) {
    if (step === 3) return (group === 0 ? listening : details)[index] ?? fallback;
    if (step === 4)
      return (
        [
          'Посмотри на границу территории вокруг музея.',
          'Встань лицом к банку со стороны Second Street. Что за зданием?',
          'Ищи остановку у входа со стороны нижней границы карты.',
          'Сверь сразу две улицы и соседство с банком.',
          'Ищи соседа в том же ряду зданий.',
          'Мысленно проведи линию от библиотеки к зданию правительства.',
          'Перейди улицу от театра прямо, не сворачивая.',
          'Ищи внутри торгового центра рядом с обувью.',
        ][index] ?? fallback
      );
    if (step === 6)
      return (
        [
          'Где гости остаются допоздна?',
          'Посчитай всех жильцов до переезда.',
          'Кто решает жить отдельно?',
          'Сравни, кому трудно помогать, а кто просто не помогает.',
          'Найди упоминание компьютера.',
          'Вспомни, в какой истории появляется Бекки.',
          'В каком описании перечислены комнаты?',
        ][index] ?? fallback
      );
    if (step === 2)
      return (
        [
          'Где книгу можно купить, а не взять на время?',
          'Где продаются средства от головной боли?',
          'Просят найти несколько отделов в одном магазине.',
          'Найди место, где можно взять книгу на время.',
          'Обрати внимание на глагол отправки.',
          'Ищи место для тренировок в помещении.',
        ][index] ?? fallback
      );
    if (step === 8)
      return retry
        ? 'Сначала определи владельца. Затем проверь, назван ли предмет после пропуска.'
        : 'Какой вопрос подходит к пропуску? Проверь, чья это вещь.';
  }
  if (path.includes('/practice-') && step === 2)
    return grammar[Number(path.slice(-2)) - 1] ?? fallback;
  if (kind === 'meaning')
    return 'Сравни смысл своего ответа с фразой из задания. Можно выразить ту же мысль другими словами.';
  return fallback;
}
