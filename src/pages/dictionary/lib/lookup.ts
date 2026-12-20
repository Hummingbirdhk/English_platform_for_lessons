import { z } from 'zod';

export function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ').replace(/’/g, "'").toLowerCase();
}

const definition = z.object({
  definition: z.string().trim().min(1),
  tags: z.array(z.string()).optional(),
});
const sense = definition.extend({
  examples: z.array(z.string()).optional(),
  translations: z
    .array(z.object({ word: z.string(), language: z.object({ code: z.string() }) }))
    .nullish(),
});
const wiki = z.object({
  entries: z.array(
    z.object({
      partOfSpeech: z.string(),
      pronunciations: z.array(z.object({ type: z.string(), text: z.string() })).optional(),
      senses: z.array(sense.extend({ subsenses: z.array(sense).optional() })),
    }),
  ),
});
const backup = z.array(
  z.object({
    phonetic: z.string().optional(),
    meanings: z.array(
      z.object({
        partOfSpeech: z.string(),
        definitions: z.array(definition.extend({ example: z.string().optional() })),
      }),
    ),
  }),
);

function fromWiki(data: unknown) {
  const items = wiki.parse(data).entries.flatMap((entry) =>
    entry.senses
      .flatMap((s) => [s, ...(s.subsenses ?? [])])
      .filter((s) => !s.tags?.some((tag) => /vulgar|offensive|obscene|derogatory|slur/i.test(tag)))
      .map((s) => ({
        part: entry.partOfSpeech,
        ipa: entry.pronunciations?.find((p) => p.type.toLowerCase() === 'ipa')?.text,
        definition: s.definition,
        example: s.examples?.[0],
        ru: [...new Set(s.translations?.filter((t) => t.language.code === 'ru').map((t) => t.word))]
          .slice(0, 4)
          .join(', '),
      })),
  );
  const [first, ...rest] = items;
  if (!first) return [];
  return [
    first,
    ...rest.sort(
      (a, b) => Number(!!b.ru) - Number(!!a.ru) || Number(!!b.example) - Number(!!a.example),
    ),
  ];
}

function fromBackup(data: unknown) {
  return backup.parse(data).flatMap((entry) =>
    entry.meanings.flatMap((m) =>
      m.definitions.map((d) => ({
        part: m.partOfSpeech,
        ipa: entry.phonetic,
        definition: d.definition,
        example: d.example,
        ru: '',
      })),
    ),
  );
}

type Result = { source: string; items: ReturnType<typeof fromWiki> };
const cache = new Map<string, Result>();
export async function lookup(term: string, signal: AbortSignal) {
  const saved = cache.get(term);
  if (saved) return saved;
  const path = encodeURIComponent(term);
  let failed = false;
  for (const [source, url, parse] of [
    [
      'FreeDictionaryAPI.com',
      'https://freedictionaryapi.com/api/v1/entries/en/' + path + '?translations=true',
      fromWiki,
    ],
    ['dictionaryapi.dev', 'https://api.dictionaryapi.dev/api/v2/entries/en/' + path, fromBackup],
  ] as const) {
    signal.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, 6000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (response.status === 404) continue;
      if (!response.ok) throw new Error();
      const items = parse(await response.json()).slice(0, 5);
      if (!items.length) continue;
      const result = { source, items };
      if (cache.size >= 80) cache.delete(cache.keys().next().value ?? '');
      cache.set(term, result);
      return result;
    } catch {
      signal.throwIfAborted();
      failed = true;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }
  if (failed) throw new Error('Unavailable');
  return null;
}
