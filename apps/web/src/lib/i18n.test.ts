import { describe, expect, it } from 'vitest';
import { LOCALES, translations } from './i18n';

// Values that are the same in every language on purpose: brand and product
// names, technical terms and non-prose symbols.
const ALLOWED_IDENTICAL = new Set([
  'EventBeacon',
  'EventBeacon · localeventfinder.community',
  'Google',
  'Google Calendar',
  'Apple',
  'Outlook',
  'ICS',
  'FAQ',
  'Menu',
  'Email',
  'Privacy',
  'Terms',
  'Contact',
  'Problem',
  'Idea',
  'OK',
  'Home',
  'Password',
]);

// A value that is an email address, a URL or a site path needs no translation.
const NEUTRAL_VALUE = /^[^\s@]+@[^\s@]+\.[^\s@]+$|^https?:\/\/\S+$|^\/\S*$/;

const english = translations.en;
const keys = Object.keys(english) as (keyof typeof english)[];

function isNeutral(value: string): boolean {
  return ALLOWED_IDENTICAL.has(value) || NEUTRAL_VALUE.test(value);
}

describe('i18n dictionary', () => {
  it('defines every English key in every language', () => {
    for (const locale of LOCALES) {
      const dict = translations[locale];
      const missing = keys.filter((k) => !(k in dict));
      expect(missing, `${locale} is missing keys: ${missing.join(', ')}`).toEqual([]);
    }
  });

  it('never leaves a value empty', () => {
    for (const locale of LOCALES) {
      const dict = translations[locale];
      const empty = keys.filter((k) => !String(dict[k] ?? '').trim());
      expect(empty, `${locale} has empty keys: ${empty.join(', ')}`).toEqual([]);
    }
  });

  it('translates every English string (no value left in English)', () => {
    const untranslated: string[] = [];
    for (const locale of LOCALES) {
      if (locale === 'en') continue;
      const dict = translations[locale];
      for (const key of keys) {
        const source = english[key];
        if (!source.trim() || isNeutral(source)) continue;
        if (dict[key] === source) untranslated.push(`${locale}.${String(key)} = “${source}”`);
      }
    }
    expect(untranslated, `untranslated keys:\n${untranslated.join('\n')}`).toEqual([]);
  });
});
