/* 语言的唯一真源：存在 <html lang> 上，React 岛通过 useSyncExternalStore 订阅。
   pre-paint 脚本负责首屏恢复，这里只负责读与广播。 */

import type { Lang } from '../data/i18n';

type Listener = () => void;

const listeners = new Set<Listener>();

export function getLang(): Lang {
  return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'zh';
}

/** SSR 时没有 localStorage，统一按默认语言出静态 HTML。 */
export function getServerLang(): Lang {
  return 'zh';
}

export function subscribeLang(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyLang(): void {
  listeners.forEach((listener) => listener());
}
