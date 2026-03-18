import { useLanguageStore } from '@/store/languageStore';
import { t, TranslationKeys } from '@/constants/i18n';
import { format } from 'date-fns';
import { enUS, es, ptBR, fr, de, zhCN, ja } from 'date-fns/locale';

const locales: Record<string, any> = { en: enUS, es, pt: ptBR, fr, de, zh: zhCN, ja };

export function useI18n() {
  const lang = useLanguageStore((s) => s.language);
  return {
    t: (key: TranslationKeys, ...args: any[]) => t(lang, key, ...args),
    formatDate: (date: Date | number, formatStr: string) => 
      format(date, formatStr, { locale: locales[lang] || enUS }),
    lang,
  };
}
