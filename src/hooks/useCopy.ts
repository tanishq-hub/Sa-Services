import { usePreferences } from './preferences';
import { translations } from '../data/translations';

export function useCopy() {
  const { language } = usePreferences();
  return (text: string) => language === 'en' ? text : translations[text]?.[language === 'hi' ? 0 : 1] ?? text;
}
