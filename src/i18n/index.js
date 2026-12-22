import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';

const STORAGE_KEY = 'zd.lang';

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function applyDocumentLanguage(lang) {
  if (typeof document === 'undefined') return;
  const resolved = lang === 'ar' ? 'ar' : 'en';
  document.documentElement.lang = resolved;
  document.documentElement.dir = resolved === 'ar' ? 'rtl' : 'ltr';
}

let arLoadPromise = null;
export async function ensureLanguageLoaded(lang) {
  if (lang !== 'ar' || i18n.hasResourceBundle('ar', 'translation')) return;
  if (!arLoadPromise) {
    arLoadPromise = import('./ar.json').then((mod) => {
      i18n.addResourceBundle('ar', 'translation', mod.default, true, true);
    });
  }
  await arLoadPromise;
}

const initialLng = getInitialLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

if (initialLng === 'ar') {
  applyDocumentLanguage('ar');
  ensureLanguageLoaded('ar').then(() => {
    i18n.changeLanguage('ar');
  });
} else {
  applyDocumentLanguage('en');
}

i18n.on('languageChanged', (lng) => {
  const resolved = lng === 'ar' ? 'ar' : 'en';
  applyDocumentLanguage(resolved);
  if (resolved === 'ar' && !i18n.hasResourceBundle('ar', 'translation')) {
    ensureLanguageLoaded('ar').then(() => {
      i18n.emit('languageChanged', 'ar');
    });
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access errors
    }
  }
});

export default i18n;
