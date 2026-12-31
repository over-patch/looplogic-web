// Only the neutral entry point chooses a language; explicit URLs stay put.
(() => {
  if (window.location.pathname !== '/') return;
  const supported = ['ja', 'en', 'ko'];
  let preferred;
  try {
    const saved = localStorage.getItem('looplogic-language-choice');
    if (supported.includes(saved)) preferred = saved;
  } catch {
    // Browser language detection also works when storage is blocked.
  }
  if (!preferred) {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
    preferred = languages.map(language => language.toLowerCase().split('-')[0])
      .find(language => supported.includes(language)) || 'en';
  }
  window.location.replace(`/${preferred}/${window.location.search}${window.location.hash}`);
})();
