import { useCallback } from 'react';
import { useLanguageStore, type AdminLanguage } from '../store/useLanguageStore';
import { en, type TranslationSchema } from './en';
import { fr } from './fr';

const DICTIONARIES: Record<AdminLanguage, TranslationSchema> = {
  en,
  fr,
};

type NestedLeafPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : NestedLeafPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = NestedLeafPaths<TranslationSchema>;

export type TranslationVars = Record<string, string | number>;

function resolvePath(dict: TranslationSchema, key: string): string {
  const parts = key.split('.');
  let current: unknown = dict;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }

  return typeof current === 'string' ? current : key;
}

function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{{${name}}}`
  );
}

/**
 * Pure translation helper for non-React contexts (stores, formatters, Zod callbacks).
 */
export function translate(
  lang: AdminLanguage,
  key: TranslationKey,
  vars?: TranslationVars
): string {
  const dict = DICTIONARIES[lang] ?? DICTIONARIES.fr;
  return interpolate(resolvePath(dict, key), vars);
}

/**
 * Reactive hook connected to useLanguageStore.
 * Any component calling useTranslation() automatically re-renders when EN/FR changes.
 */
export function useTranslation() {
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);

  const t = useCallback(
    (key: TranslationKey, vars?: TranslationVars) => translate(lang, key, vars),
    [lang]
  );

  return { t, lang, setLang };
}
