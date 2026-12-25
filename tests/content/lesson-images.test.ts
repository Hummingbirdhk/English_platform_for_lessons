import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { imageSize } from 'image-size';
import { expect, it } from 'vitest';
import { loadAllContent } from '../../src/content/loadContent';
import { lessonSectionSchema } from '../../src/content/schema/lessonSchema';

function checkImage(bytes: Uint8Array, label: string) {
  const { width, height, type } = imageSize(bytes);
  if (type !== 'svg') {
    expect(
      Math.max(width, height),
      label + ' (' + width + '×' + height + '): use the full-size original',
    ).toBeGreaterThanOrEqual(1200);
  }
}

it('accepts local illustrations and rejects a thumbnail as the original', () => {
  const section = {
    type: 'intro',
    id: 'intro',
    title: 'Ice rink',
    body: 'What can you see?',
    illustration: { src: 'illustrations/rink.webp', alt: 'Ice rink' },
  };
  expect(lessonSectionSchema.parse(section)).toEqual(section);
  expect(() =>
    checkImage(
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
      'thumb',
    ),
  ).toThrow(/full-size original/);
});

it('checks the originals used by lessons before publishing', () => {
  const assets = new Set<string>();
  for (const directory of ['public/interactive', 'public/illustrations']) {
    if (!existsSync(directory)) continue;
    for (const file of readdirSync(directory, { recursive: true, encoding: 'utf8' })) {
      if (
        /\.(webp|png|jpe?g|avif|gif)$/i.test(file) &&
        !file.split(sep).some((part) => ['ui', 'thumbnails'].includes(part))
      )
        assets.add(join(directory, file));
    }
  }
  const base = 'https://lesson.invalid/';
  function local(src: string, from = base) {
    const url = new URL(src, from);
    if (url.origin !== new URL(base).origin)
      throw new Error('Use a local illustration file in ' + from);
    const path = join(
      'public',
      decodeURIComponent(url.pathname).replace(/^\/English_platform_for_lessons\//, '/'),
    );
    if (!resolve(path).startsWith(resolve('public') + sep)) throw new Error('Invalid public path');
    return path;
  }
  for (const lesson of loadAllContent().lessons) {
    for (const section of lesson.sections) {
      if (section.type === 'intro' && section.illustration)
        assets.add(local(section.illustration.src));
      if (section.type !== 'embed' || /^https?:/i.test(section.src)) continue;
      const file = local(section.src);
      const html = readFileSync(file, 'utf8').replace(
        /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,
        '',
      );
      const doc = new DOMParser().parseFromString(html, 'text/html');
      for (const img of doc.querySelectorAll('img[src],[data-zoom-src]')) {
        if (img.closest('button,a,[role=button],[data-no-zoom],[onclick],[aria-hidden=true]'))
          continue;
        const src = img.getAttribute('data-zoom-src') || img.getAttribute('src');
        if (!src || src.startsWith('data:image/svg+xml')) continue;
        if (src.startsWith('data:')) checkImage(Buffer.from(src.split(',')[1], 'base64'), file);
        else assets.add(local(src, new URL(section.src, base).href));
      }
    }
  }
  for (const asset of assets) checkImage(readFileSync(asset), relative('public', asset));
});
