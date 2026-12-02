import { useEffect, useState, useSyncExternalStore } from 'react';

import { I18N } from '../data/i18n';
import { getLang, getServerLang, subscribeLang } from '../scripts/lang-store';

const STORAGE_KEY = 'intro-theme';

type ThemeId = 'apple' | 'claude' | 'dark';

interface Option {
  id: ThemeId;
  key: 'theme.light' | 'theme.paper' | 'theme.dark';
  shortZh: string;
  shortEn: string;
  aria: string;
}

const OPTIONS: Option[] = [
  { id: 'apple', key: 'theme.light', shortZh: '白', shortEn: 'Light', aria: '简白主题' },
  { id: 'claude', key: 'theme.paper', shortZh: '纸', shortEn: 'Paper', aria: '暖纸主题' },
  { id: 'dark', key: 'theme.dark', shortZh: '暗', shortEn: 'Dark', aria: '暗色主题' },
];

function currentTheme(): ThemeId {
  const value = document.documentElement.getAttribute('data-theme');
  return value === 'claude' || value === 'dark' ? value : 'apple';
}

export default function ThemeToggle() {
  const lang = useSyncExternalStore(subscribeLang, getLang, getServerLang);
  /* SSR 只能按默认主题渲染；挂载后跟 pre-paint 脚本写入的 data-theme 对齐。
     滑块位置本来就由 CSS 跟着 data-theme 走，所以这里只影响 .active 与 aria-pressed。 */
  const [theme, setTheme] = useState<ThemeId>('apple');

  useEffect(() => {
    setTheme(currentTheme());
  }, []);

  function choose(id: ThemeId): void {
    document.documentElement.setAttribute('data-theme', id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* 隐私模式下写不进去也不影响本次切换 */
    }
    setTheme(id);
  }

  return (
    <div className="theme-toggle" role="group" aria-label="外观主题切换">
      <span className="tt-thumb" aria-hidden="true" />
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          className={theme === option.id ? 'tt-opt active' : 'tt-opt'}
          data-set={option.id}
          data-short={lang === 'en' ? option.shortEn : option.shortZh}
          aria-label={option.aria}
          aria-pressed={theme === option.id}
          onClick={() => choose(option.id)}
        >
          {I18N[option.key][lang]}
        </button>
      ))}
    </div>
  );
}
