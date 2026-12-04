import { createContext, useContext } from 'react';
import { Lang, T } from './i18n';
import { TOOL_UI_DICT } from './toolUiDict';

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  tx: (ruText: string) => string;
}

export const translateUiText = (ruText: string, lang: Lang): string => {
  if (lang === 'ru') return ruText;
  const entry = TOOL_UI_DICT[ruText];
  if (!entry) return ruText;
  return entry[lang] || entry.en || ruText;
};

export const LangContext = createContext<LangContextValue>({
  lang: 'ru',
  setLang: () => {},
  t: (key: string) => T.ru[key] || key,
  tx: (ruText: string) => ruText,
});

export const useLang = () => useContext(LangContext);
