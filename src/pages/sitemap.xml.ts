import type { APIRoute } from 'astro';
import { languages } from '../data/languages';

// Dates of substantive content changes, independent of the build clock.
const updated = {
  home: '2027-01-01',
  privacy: '2027-01-01',
  terms: '2026-09-13',
};

// Only localized, canonical pages. The root, legal aliases and legacy
// game links are redirects, duplicates or explicitly marked noindex.
const legal = import.meta.glob(['./*/privacy/index.astro', './*/terms/index.astro']);

export const GET: APIRoute = ({ site }) => {
  const urls = languages.flatMap(({ code }) => {
    const entries = [{ path: `${code}/`, date: updated.home }];
    for (const kind of ['privacy', 'terms'] as const) {
      const path = `${code}/${kind}/`;
      if (`./${path}index.astro` in legal) entries.push({ path, date: updated[kind] });
    }
    return entries;
  });
  const rows = urls.map(({ path, date }) =>
    `  <url><loc>${new URL(path, site)}</loc><lastmod>${date}</lastmod></url>`
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>
`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
