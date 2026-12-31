import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const read = file => readFileSync(join(dist, file), 'utf8');
const origin = 'https://looplogic.overpatch.dev';
const sitemap = read('sitemap.xml');
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.ok(read('robots.txt').includes(`Sitemap: ${origin}/sitemap.xml`));
assert.equal(sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)?.length, listed.length);

const canonical = [];
for (const file of readdirSync(dist, { recursive: true })) {
  if (!file.endsWith('index.html')) continue;
  const html = read(file);
  const url = origin + '/' + file.slice(0, -'index.html'.length);
  if (html.includes('content="noindex"')) continue;
  if (html.includes(`rel="canonical" href="${url}"`)) canonical.push(url);
}
assert.deepEqual(listed.sort(), canonical.sort());

const keywords = { ja: 'スリザーリンク', en: 'Slitherlink', ko: '슬리더링크' };
for (const [lang, word] of Object.entries(keywords)) {
  const html = read(`${lang}/index.html`);
  assert.ok(listed.includes(`${origin}/${lang}/`));
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(title.includes(word) && title.includes('Loop Logic') && description.includes(word));
  assert.ok(html.includes(`property="og:title" content="${title}"`));
  assert.ok(html.includes(`name="twitter:description" content="${description}"`));
  for (const code of Object.keys(keywords)) {
    assert.ok(html.includes(`hreflang="${code}" href="${origin}/${code}/"`));
  }
  const guide = html.split('id="slitherlink"')[1];
  assert.ok(guide.includes(word) && guide.includes('href="#try-puzzle"'));
  assert.equal(guide.match(/<summary\b/g)?.length, 4);
}
console.log(`PASS: ${listed.length} canonical sitemap URLs, localized metadata and static guides.`);
