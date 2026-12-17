/* Общие настройки: оформление. Читаются после hydrate() хранилища. */
import { createStore, useStore } from './store';
import { load, save } from './storage';
import { type ThemeId } from '../theme/tokens';
import { type StyleId } from '../theme/styles';

const TKEY = 'islamua_theme';

export type ArabicFont = 'scheherazade' | 'amiri';
export type ThemeState = { theme: ThemeId; style: StyleId; pattern: boolean; nightMidnight: boolean; arabicFont: ArabicFont };
export const DEFAULT_THEME: ThemeState = { theme: 'sapphire', style: 'focus', pattern: true, nightMidnight: false, arabicFont: 'scheherazade' };

export const themeStore = createStore<ThemeState>({ ...DEFAULT_THEME }, v => save(TKEY, v));

/* Прочитать сохранённые настройки (после hydrate) */
export function initSettings() {
  themeStore.replace({ ...DEFAULT_THEME, ...load(TKEY, DEFAULT_THEME) });
}

export const useThemeSettings = () => useStore(themeStore);
