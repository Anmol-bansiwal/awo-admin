import { create } from 'zustand';

/** Supported admin panel API & UI languages. */
export type AdminLanguage = 'en' | 'fr';

const LANG_STORAGE_KEY = 'awo_admin_lang';

const applyLangToDocument = (lang: AdminLanguage) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.title =
      lang === 'fr'
        ? 'Portail d’administration AWO'
        : 'AWO Management Portal - Admin Console';
  }
};

export function getStoredAdminLanguage(): AdminLanguage {
  if (typeof window === 'undefined') return 'fr';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') {
      applyLangToDocument(saved);
      return saved;
    }
  } catch {
    // ignore storage access errors
  }
  applyLangToDocument('fr');
  return 'fr';
}

interface LanguageState {
  lang: AdminLanguage;
  setLang: (lang: AdminLanguage) => void;
  toggleLang: () => void;
}

/**
 * Zustand store managing the admin panel's selected language (`fr` default | `en`).
 */
export const useLanguageStore = create<LanguageState>((set, get) => ({
  lang: getStoredAdminLanguage(),

  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage access errors
    }
    applyLangToDocument(lang);
    set({ lang });
  },

  toggleLang: () => {
    const next: AdminLanguage = get().lang === 'fr' ? 'en' : 'fr';
    get().setLang(next);
  },
}));
