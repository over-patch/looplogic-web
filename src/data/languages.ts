export const languages = [
  { code: 'en', label: 'English', locale: 'en_US', store: 'us' },
  { code: 'ja', label: '日本語', locale: 'ja_JP', store: 'jp' },
  { code: 'ko', label: '한국어', locale: 'ko_KR', store: 'kr' },
] as const;

export type Language = typeof languages[number]['code'];

export function translate(lang: Language) {
  return (ja: string, en: string, ko: string) => ({ ja, en, ko })[lang];
}

export function appleStore(lang: Language) {
  const country = languages.find(l => l.code === lang)!.store;
  return `https://apps.apple.com/${country}/app/loop-logic/id6758883537`;
}
