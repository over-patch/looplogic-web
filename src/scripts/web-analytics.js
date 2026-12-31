// Public ID of Loop Logic's GA4 Web stream. App events use a separate namespace.
const measurementId = 'G-MS88CJRFM8';
const consentKey = 'looplogic-analytics-v1';
const sessionKey = 'looplogic-events-v1';
const sources = ['video', 'share', 'other'];

export function channel(location, production) {
  if (!/^\/(ja|en|ko)\/$/.test(location.pathname)) return;
  if (new URLSearchParams(location.search).get('metrics') === 'debug') {
    if (['127.0.0.1', 'localhost'].includes(location.hostname)) return 'console';
    return;
  }
  if (production && location.origin === 'https://looplogic.overpatch.dev') return 'ga4';
}

export function createTracker(send, storage, lang, from) {
  const seen = new Set();
  let source = sources.includes(from) ? from : 'other';
  return (action, mode, puzzle, link) => {
    // A page restored by Back may have an older snapshot than the other language.
    try {
      const session = JSON.parse(storage?.getItem(sessionKey) ?? 'null');
      if (sources.includes(session?.source)) source = session.source;
      if (Array.isArray(session?.seen)) session.seen.forEach(key => seen.add(key));
    } catch { /* Memory only */ }
    const key = action === 'visit' ? action : action + ':' + puzzle;
    if (action !== 'store_click') {
      if (seen.has(key)) return;
      seen.add(key);
      try {
        storage?.setItem(sessionKey, JSON.stringify({ seen: [...seen], source }));
      } catch { /* Storage may be full. */ }
    }
    const params = { site_lang: lang, entry_source: source, game_mode: mode,
      puzzle_id: puzzle, content_group: mode + '/' + puzzle };
    if (action === 'store_click') {
      params.store = link.store;
      params.placement = link.placement;
      params.content_group = link.placement + '/' + link.store;
    }
    send('web_' + action, params);
  };
}

function googleTag() {
  const queue = window.dataLayer ??= [];
  function gtag() { queue.push(arguments); }
  const page = { page_location: location.origin + location.pathname, page_referrer: '' };
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('config', measurementId, {
    ...page, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_domain: location.hostname, cookie_prefix: 'looplogic',
  });
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(script);
  return (name, params) => gtag('event', name, { ...page, ...params });
}

export function initAnalytics(production = import.meta.env.PROD) {
  const output = channel(location, production);
  const panel = document.getElementById('analytics-choice');
  const settings = document.getElementById('analytics-settings');
  let track;
  const record = (action, link) => track?.(action, document.getElementById('try-puzzle').dataset.mode,
    document.getElementById('board').dataset.puzzle, link);
  if (!output) return record;

  const readChoice = () => {
    try { return localStorage.getItem(consentKey); } catch { return null; }
  };
  function enable() {
    if (track) return;
    let storage;
    try { storage = sessionStorage; } catch { /* Memory only */ }
    const send = output === 'console'
      ? (name, fields) => console.info('[Loop Logic]', name, JSON.stringify(fields))
      : googleTag();
    track = createTracker(send, storage, document.documentElement.lang,
      new URLSearchParams(location.search).get('from'));
    record('visit');
  }
  function disable() {
    if (!track) return;
    track = undefined;
    window['ga-disable-' + measurementId] = true;
    try { sessionStorage.removeItem(sessionKey); } catch { /* Memory only */ }
    location.reload();
  }
  settings.hidden = false;
  settings.onclick = () => {
    panel.hidden = false;
    panel.querySelector('button').focus();
  };
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      const choice = button.dataset.choice;
      try { localStorage.setItem(consentKey, choice); } catch { /* Current page only */ }
      panel.hidden = true;
      if (choice === 'yes') enable();
      else disable();
    };
  }
  function sync() {
    const choice = readChoice();
    panel.hidden = choice === 'yes' || choice === 'no';
    if (choice === 'yes') enable();
    else disable();
  }
  window.addEventListener('storage', event => {
    if (!event.key || event.key === consentKey) sync();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-store][data-placement]');
    if (link) record('store_click', link.dataset);
  });
  sync();
  return record;
}
