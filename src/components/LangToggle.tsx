import { useSyncExternalStore } from 'react';

import { getLang, getServerLang, subscribeLang } from '../scripts/lang-store';
import { toggleLang } from '../scripts/lang';

export default function LangToggle() {
  const lang = useSyncExternalStore(subscribeLang, getLang, getServerLang);
  const isEn = lang === 'en';

  return (
    <button
      type="button"
      className="lang-btn"
      id="langBtn"
      aria-label={isEn ? '切换为中文' : 'Switch to English'}
      onClick={() => toggleLang()}
    >
      {isEn ? '中' : 'EN'}
    </button>
  );
}
