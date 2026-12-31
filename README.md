# Loop Logic Web

Multilingual Astro product website for https://looplogic.overpatch.dev/.
The root `/` automatically selects Japanese `/ja/`, English `/en/` or Korean `/ko/`. Explicit language URLs never auto-redirect.

## Development

- `pnpm install --frozen-lockfile`
- `pnpm dev`
- `pnpm build`

## Content and assets

Public claims were checked against the official Apple and Google store listings on 2026-09-11:
- https://apps.apple.com/jp/app/loop-logic/id6758883537
- https://play.google.com/store/apps/details?id=ch.overpatch.looplogic

The existing app icon is from the Loop Logic app repository. Gameplay screenshots supplied on 2026-09-13 are stored as original 1206×2622 PNGs under `src/assets/screenshots/{ja,en}/`: `standard.png` (completed Standard puzzle), `adventure.png` (Adventure gameplay), and `buffs.png` (buff selection). The six files were moved from `sozai/` and renamed without modifying their contents. The previous three store-marketing JPEGs were deleted.

`AppScreen.astro` selects screenshots by locale. All three `symbol.png` files are original 1320×2868 captures of Basic 4×4 Vol.1-3 from `store-assets/apps/looplogic/assets/store15-symbol-{ja,en,ko}-*.png`. The app introduction shows the full screen. The preview after the third lesson shows the central board using CSS.

The Korean Adventure section uses the Korean buff selection screenshot from `gallery15-phone-ko-choices-*.png`.

`/ja/`, `/en/` and `/ko/` open with the same playable board in `Practice.astro`. The former `/ja/play/` entry redirects to `/ja/`. The three lessons lead into classic and symbol puzzles. Players can also select a puzzle from the rules dialog. Edit puzzle definitions in `src/data/practice.ts` and robot dialogue, hints and board labels in `src/data/practice-copy.ts`.

Green lines are fixed, purple lines are editable, and matching A cells must use the same sides in the same orientation. When adding a puzzle, run `pnpm test`. The tests enumerate all 213 loops on the 3×3 board and require a unique solution using just the visible numbers and A cells, even without the starting lines. They also check the actual win condition and hint sequence.

Shared content: `src/components/Home.astro`. Shared styling: `src/styles/global.css`.
Both store destinations are explicit; there is no automatic platform redirect.
The root selects the saved manual choice first, then the first supported browser language, falling back to English. Detection runs in the head before content rendering and uses location.replace, preserving query parameters and section anchors. Without JavaScript the root shows English with working language links. Manual language switches use localStorage key `looplogic-language-choice`; the old banner preference is ignored because it also recorded dismissals. Language-specific URLs always stay in the requested language. Legal pages live under `/en/` and `/ja/`; previous `/privacy/` and `/terms/` URLs remain available as English aliases with canonical links to `/en/`.

## Progress and Web analytics

The three home pages share the current mode, puzzle selection, moves and undo history in this tab via sessionStorage (`looplogic-practice-v1`). A reset affects the selected puzzle. When all nine are complete, Play again restarts the selected mode. Gameplay works without analytics or storage.

The production build uses the existing Loop Logic GA4 Web stream (`G-MS88CJRFM8`) only on https://looplogic.overpatch.dev/ at the three explicit language paths. Visitors can opt in beneath the board or change their choice from the footer. The browser stores this preference in localStorage (`looplogic-analytics-v1`). The Google tag loads only after consent. Declining stops future collection. No moves made before consent are replayed to Analytics.

| GA4 event | Counted when | Content group |
| --- | --- | --- |
| `web_visit` | Once per consenting tab | Current mode/puzzle |
| `web_first_move` | First move per puzzle in the tab, including erasing a line | Mode/puzzle, e.g. `learn/count` |
| `web_clear` | First solution per puzzle in the tab | Mode/puzzle |
| `web_store_click` | Each store badge click | Placement/store, e.g. `practice/apple` or `footer/google` |

Filter GA4 by Web stream and event name. Break down by Content group and Page path. Standard page views can include language changes. The custom events carry `site_lang`, `game_mode`, `puzzle_id` and `entry_source`, plus `placement` and `store` for badge clicks. For campaign links use `?from=video` or `?from=share`. Other traffic is grouped as `other`, including untagged referrals. The source is recorded at opt-in. Register additional custom dimensions in GA4 if needed for reporting on those parameters. No individual lines, raw query strings or referrer URLs are included in the custom events.

For the first lesson, compare `web_first_move` for `learn/count` to `web_visit`. Players can skip lessons or consent mid-game. Counts cover consenting traffic only and deduplication is page-local when sessionStorage is unavailable. Store clicks do not confirm a store visit, QR scan or installation. Legacy play routes and legal pages are outside this funnel.

Test locally at `http://127.0.0.1:4321/ja/?metrics=debug&from=video`. After Allow, inspect the browser console for `[Loop Logic]`. The debug flag applies to that URL only. Localhost never loads the Google tag. The automated tests use a mock queue without a network connection.

## Publication

Production uses GitHub Pages at https://looplogic.overpatch.dev/. The `.openai/hosting.json` manifest continues to identify the separate private Sites review deployment.

Pull requests run `.github/workflows/ci.yml`: install the locked dependencies, run the existing puzzle tests, and build the static Astro site. After CI passes, merge the PR into `main`. Every push to `main` runs `.github/workflows/deploy.yml`, which repeats the tests and build, uploads only `dist/`, and deploys through GitHub's built-in Pages/OIDC permissions without repository secrets. Manual deployment is available from Actions on `main` only. Branch pushes and PRs do not update production; failed builds leave the existing deployment in place.

Repository Settings → Pages must use **GitHub Actions** as the source, `looplogic.overpatch.dev` as the custom domain, and **Enforce HTTPS** once the certificate is ready. Pages must be available under the repository's visibility and GitHub plan. `public/CNAME` is copied into the build and records the intended domain; repository settings and DNS must also be configured.

In Porkbun, keep this DNS record (replace any conflicting record for the same host):

```text
Type:  CNAME
Host:  looplogic
Value: over-patch.github.io
```

Do not add A/AAAA records for this subdomain. After deployment, verify HTTPS, `/`, `/en/`, `/ja/`, `/ko/`, the localized legal pages, `/robots.txt`, `/sitemap.xml`, and a nonexistent URL returning 404. Confirm canonical/hreflang URLs use the production domain. To roll back, revert the relevant change through a PR, pass CI, and merge into `main`.

Canonical legal pages live at `/en/privacy/`, `/en/terms/`, `/ja/privacy/`, and `/ja/terms/`. `/privacy/` and `/terms/` remain English aliases. The Korean home page labels its legal links as English and uses the English routes.

The four original HTML documents in `src/data/legal/` are byte-for-byte copies from https://github.com/over-patch/overpatch-legal/tree/0ee155d7e088af5f2ee7c6bb955fae95ca1d0910/looplogic (imported 2026-09-12). `LegalPage.astro` renders the original document from its first heading through its footer, preserving all policy wording, dates, and contact details. Only the surrounding site navigation and presentation change; privacy heading levels are normalized without changing their text. Language switches stay on the same document.

The original GitHub Pages site and app/store links are unchanged. After the production domain is activated, app/store legal URLs can be updated separately; existing users can continue opening the old URLs.

## UI refinement (2026-09-12)

- Shared StoreLinks uses official black store badges with equal visual height; copy applies to phones and tablets. Google Play uses the official English badge on the English and Japanese pages because the legacy Japanese asset endpoints are unavailable. Apple badges are localized.
- Korean badges come from https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/ko-kr and https://play.google.com/intl/ko_kr/badges/static/images/badges/ko_badge_web_generic.png .
- Badge sources: https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg ; https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/ja-jp ; https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png . Artwork is preserved without modification.
- The earlier English demo is retained in `FirstLoop.astro` for reference. All three home pages now use the interactive lessons.
- Adventure introduction consolidates the repeated bridge and journey explanation. Store badges appear after the three lessons and in each locale’s final download section; the sticky header provides access from anywhere on the page.
- Screenshots are now non-interactive; the former enlargement dialog and its script have been removed.
- Global and Adventure styles are consolidated; practice edge targets have a 44px minimum short side. The main page was checked at 320, 390, 768 and 1280px widths across both locales.

## App-first redesign (2026-09-13)

- Japanese and English home pages lead with explicit iOS/Android app positioning, store badges, and two gameplay screens. Localized screenshots are displayed without cropping and remain non-interactive.
- Standard and Adventure modes are presented together near the top, each with gameplay imagery. Adventure introduces buffs in plain language alongside the localized buff selection screen.
- Detailed buff combinations, the four-stage example, and challenge limits remain available in a native disclosure. The repeated three-step tutorial is replaced by a visible playable demo near the top, preserving both puzzles, hints, pause, reset, and direct `#try-puzzle` links.
- Presentation changes are scoped to `src/styles/home.css`. Legal documents, store destinations, and language selection are preserved. Each language displays its own screenshots.

## Phone handoff

Desktop download sections (900px and wider) include separate App Store and Google Play QR codes in `public/images/qr/`. They encode the same direct store URLs as the badges, with Japanese/US/Korean App Store destinations selected by page language. They never point to the private review site. Mobile retains the store badges without QR codes. Regenerate with `scripts/generate-store-qr.py` using Python `qrcode==8.2`; generated SVG files are committed, so the app has no QR runtime dependency.

The shared `LanguageSwitcher.astro` shows a globe and localized Language label (icon-only on small screens). Its expandable list uses each language’s native name and marks the current language. Add menu options in its `languages` array alongside the corresponding localized routes and entry-point detection support. It preserves the current legal page, query, anchor, and remembered manual choice. Native details and links remain usable without JavaScript.

## Technical SEO (2026-09-13)

- The visible home-page text, CSS, gameplay and language redirects are preserved.
- Original screenshot PNGs now live in `src/assets/screenshots/{ja,en}/`. Astro generates WebP variants at 240, 480, 720 and 960px widths (quality 90), with responsive selection and unchanged aspect ratios. Only the main hero screenshot has high fetch priority; both hero screenshots remain eager. Replace the original assets to regenerate all sizes on build.
- Home pages include localized Open Graph and X metadata using the existing app icon, plus MobileApplication JSON-LD grounded in the visible app information. No ratings or reviews are invented; Google software-app rich-result eligibility is not claimed without a qualifying review/rating.
- The sitemap lists the six canonical locale pages. The neutral `/` entry still selects a language and declares `/en/` canonical; it remains the hreflang x-default destination but is excluded from the sitemap.
- Production URLs remain `https://looplogic.overpatch.dev`. The Sites review deployment is owner-private, so publishing it does not enable Google indexing. Activate the public domain and verify HTTPS, 200 responses, robots headers, canonical/hreflang and sitemap before submitting to Search Console. Confirm nonexistent URLs return 404.
- Search Console ownership verification and analytics are not configured by this change. Once the public site is active, submit `/sitemap.xml` and inspect `/ja/` and `/en/`. For analytics, select a collector and account first; existing store-link attributes identify store and placement. Store clicks are not installations.
