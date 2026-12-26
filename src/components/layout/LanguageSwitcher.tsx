import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { LANG_STORAGE_KEY } from '../../i18n';

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current = i18n.language === 'hi' ? 'hi' : 'en';

  const toggle = () => {
    const next = current === 'en' ? 'hi' : 'en';
    void i18n.changeLanguage(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch language (current: ${current === 'en' ? 'English' : 'Hindi'})`}
      title={current === 'en' ? 'Switch to Hindi' : 'Switch to English'}
      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
    >
      <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      <span>{current === 'en' ? 'EN' : 'हिं'}</span>
    </button>
  );
}
