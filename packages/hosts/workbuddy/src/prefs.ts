import {
  parseContentWidth,
  parseLocale,
  parseThemePreset,
  serializeTextStyle,
  type ContentWidth,
  type Locale,
  type TextStyle,
  type ThemePreset,
} from '@draft-canvas/ui';

/** The part of the Web Storage interface this module uses. `window.localStorage` satisfies it. */
export interface PrefsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const LOCALE_KEY = 'draft-canvas:v1:locale';
export const TEXT_STYLE_KEY = 'draft-canvas:v1:text-style';
export const DISMISSED_BANNERS_KEY = 'draft-canvas:v1:dismissed-banners';
export const THEME_KEY = 'draft-canvas:v1:theme';
export const SOUND_KEY = 'draft-canvas:v1:sound';
export const CONTENT_WIDTH_KEY = 'draft-canvas:v1:content-width';

function defaultStorage(): PrefsStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function read(key: string, storage: PrefsStorage | null): string | null {
  if (storage === null) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string, storage: PrefsStorage | null): void {
  if (storage === null) return;
  try {
    storage.setItem(key, value);
  } catch {
    // The choice then lasts until the panel closes.
  }
}

export function readStoredLocale(storage: PrefsStorage | null = defaultStorage()): Locale | null {
  return parseLocale(read(LOCALE_KEY, storage));
}

export function writeStoredLocale(locale: Locale, storage: PrefsStorage | null = defaultStorage()): void {
  write(LOCALE_KEY, locale, storage);
}

export function readStoredTextStyle(storage: PrefsStorage | null = defaultStorage()): string | null {
  return read(TEXT_STYLE_KEY, storage);
}

export function writeStoredTextStyle(style: TextStyle, storage: PrefsStorage | null = defaultStorage()): void {
  write(TEXT_STYLE_KEY, serializeTextStyle(style), storage);
}

export function readStoredDismissedBanners(storage: PrefsStorage | null = defaultStorage()): string | null {
  return read(DISMISSED_BANNERS_KEY, storage);
}

export function writeStoredDismissedBanners(json: string, storage: PrefsStorage | null = defaultStorage()): void {
  write(DISMISSED_BANNERS_KEY, json, storage);
}

/** The panel theme preset the user picked (`blue` | `paper` | `dark`); `null` means never picked. */
export function readStoredTheme(storage: PrefsStorage | null = defaultStorage()): ThemePreset | null {
  return parseThemePreset(read(THEME_KEY, storage));
}

export function writeStoredTheme(theme: ThemePreset, storage: PrefsStorage | null = defaultStorage()): void {
  write(THEME_KEY, theme, storage);
}

/** `'on'` / `'off'`; `null` means the user never turned UI sounds on. */
export function readStoredSound(storage: PrefsStorage | null = defaultStorage()): string | null {
  return read(SOUND_KEY, storage);
}

export function writeStoredSound(enabled: boolean, storage: PrefsStorage | null = defaultStorage()): void {
  write(SOUND_KEY, enabled ? 'on' : 'off', storage);
}

/** The document-column width (`narrow` | `standard` | `wide`); `null` means never picked. */
export function readStoredContentWidth(storage: PrefsStorage | null = defaultStorage()): ContentWidth | null {
  return parseContentWidth(read(CONTENT_WIDTH_KEY, storage));
}

export function writeStoredContentWidth(width: ContentWidth, storage: PrefsStorage | null = defaultStorage()): void {
  write(CONTENT_WIDTH_KEY, width, storage);
}
