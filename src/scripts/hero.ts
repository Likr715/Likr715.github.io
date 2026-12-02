/* 首屏的两处动态文案：按时间问候 + 打字机。
   语言切换时由 lang-store 的通知触发重算。 */

import type { Lang } from '../data/i18n';
import { getLang, subscribeLang } from './lang-store';

const PHRASES: Record<Lang, string[]> = {
  zh: [
    '汕头大学 · 生物医学工程 · 大一',
    'Stay hungry, stay foolish.',
    '但行好事，莫问前程。',
    '把简单的事做到极致，就是不简单。',
  ],
  en: [
    'Shantou University · Biomedical Engineering · Freshman',
    'Stay hungry, stay foolish.',
    'Do good deeds and worry not about the road ahead.',
    'Doing simple things extraordinarily well is anything but simple.',
  ],
};

let typingTimer: number | undefined;

function renderGreeting(): void {
  const node = document.getElementById('greeting');
  if (!node) return;

  const isEn = getLang() === 'en';
  const h = new Date().getHours();

  if (isEn) {
    const g =
      h < 6
        ? 'Good evening 🌙'
        : h < 11
          ? 'Good morning ☀️'
          : h < 14
            ? 'Good afternoon 🌤️'
            : h < 18
              ? 'Good afternoon 🌇'
              : 'Good evening 🌆';
    node.textContent = g + ', welcome to my page';
    return;
  }

  const gz =
    h < 6
      ? '夜深了 🌙'
      : h < 11
        ? '早上好 ☀️'
        : h < 14
          ? '中午好 🌤️'
          : h < 18
            ? '下午好 🌇'
            : '晚上好 🌆';
  node.textContent = gz + '，欢迎来到我的主页';
}

function startTyping(): void {
  const node = document.getElementById('typing');
  if (!node) return;

  const phrases = PHRASES[getLang()];

  if (typingTimer !== undefined) window.clearTimeout(typingTimer);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    node.textContent = phrases[0] ?? '';
    return;
  }

  let phraseIndex = 0;
  let chars = 0;
  let deleting = false;

  const tick = (): void => {
    const text = phrases[phraseIndex] ?? '';
    node.textContent = text.slice(0, chars);

    if (!deleting && chars < text.length) {
      chars++;
      typingTimer = window.setTimeout(tick, 110);
    } else if (deleting && chars > 0) {
      chars--;
      typingTimer = window.setTimeout(tick, 45);
    } else if (!deleting) {
      deleting = true;
      typingTimer = window.setTimeout(tick, 2300);
    } else {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      typingTimer = window.setTimeout(tick, 500);
    }
  };

  tick();
}

export function initHero(): void {
  renderGreeting();
  startTyping();
  subscribeLang(() => {
    renderGreeting();
    startTyping();
  });
}
