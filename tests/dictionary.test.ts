import { expect, it, vi, afterEach } from 'vitest';
import { lookup, normalize } from '../src/pages/dictionary/lib/lookup';

afterEach(() => vi.unstubAllGlobals());

it('keeps examples and Russian translations together for a phrase', async () => {
  const fetcher = vi.fn().mockResolvedValue(
    Response.json({
      entries: [
        {
          partOfSpeech: 'verb',
          pronunciations: [{ type: 'ipa', text: '/test/' }],
          senses: [
            {
              definition: 'to care for',
              examples: ['I look after my cat.'],
              translations: [
                { language: { code: 'ru' }, word: 'присматривать за' },
                { language: { code: 'fr' }, word: 'garder' },
              ],
            },
          ],
        },
      ],
    }),
  );
  vi.stubGlobal('fetch', fetcher);
  const result = await lookup(normalize(' Look  after '), new AbortController().signal);
  expect(fetcher.mock.calls[0][0]).toContain('/en/look%20after?translations=true');
  expect(result?.items[0]).toMatchObject({
    ru: 'присматривать за',
    example: 'I look after my cat.',
    ipa: '/test/',
  });
});
it('uses the open source backup when the first server is down', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockRejectedValueOnce(new Error())
      .mockResolvedValueOnce(
        Response.json([
          { meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'a fruit' }] }] },
        ]),
      ),
  );
  expect((await lookup('apple', new AbortController().signal))?.items[0].definition).toBe(
    'a fruit',
  );
});
it('distinguishes no matches from outages', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
  expect(await lookup('nonesuchword', new AbortController().signal)).toBeNull();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error()));
  await expect(lookup('offline', new AbortController().signal)).rejects.toThrow();
});
