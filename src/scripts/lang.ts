/* 中英切换：把 67 处 [data-i18n] 的文本、标题、图片 alt、灯箱文案换掉。
   全量文本不走 React，避免整页 hydration；岛只负责按钮与状态广播。 */

import { I18N, TITLES } from '../data/i18n';
import type { Lang } from '../data/i18n';
import { getLang, notifyLang } from './lang-store';

const STORAGE_KEY = 'intro-lang';

let curtainBusy = false;

function el<T extends Element>(selector: string): T | null {
  return document.querySelector<T>(selector);
}

function all<T extends Element>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}

function render(lang: Lang): void {
  const isEn = lang === 'en';

  document.documentElement.setAttribute('lang', isEn ? 'en' : 'zh-CN');
  document.title = TITLES[lang];

  all<HTMLElement>('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (key && I18N[key]) node.textContent = I18N[key][lang];
  });

  all<HTMLElement>('[data-i18n-html]').forEach((node) => {
    const key = node.getAttribute('data-i18n-html');
    if (key && I18N[key]) node.innerHTML = I18N[key][lang];
  });

  all<HTMLImageElement>('[data-i18n-photo-alt]').forEach((img) => {
    const key = img.getAttribute('data-i18n-photo-alt');
    if (key && I18N[key]) img.alt = I18N[key][lang];
  });

  const box = el<HTMLElement>('#lightbox');
  if (box) box.setAttribute('aria-label', I18N['lightbox.label'][lang]);

  const closeBtn = el<HTMLElement>('#lightboxClose');
  if (closeBtn) closeBtn.setAttribute('aria-label', I18N['lightbox.close'][lang]);

  /* 灯箱开着时同步图注 */
  const lightboxImg = el<HTMLImageElement>('#lightboxImg');
  const caption = el<HTMLElement>('#lightboxCaption');
  if (lightboxImg && caption && box && box.classList.contains('open')) {
    const key = lightboxImg.getAttribute('data-title-key');
    caption.textContent = key && I18N[key] ? I18N[key][lang] : '';
  }

  const hamburger = el<HTMLElement>('#hamburger');
  if (hamburger) {
    const open = hamburger.classList.contains('open');
    hamburger.setAttribute(
      'aria-label',
      open ? (isEn ? 'Close menu' : '关闭菜单') : (isEn ? 'Open menu' : '打开菜单'),
    );
  }

  /* 主题按钮的字、语言按钮的字、打字机与问候语都订阅这个通知自行更新 */
  notifyLang();
}

/** 切换语言。persist=true 表示用户主动点击：写存储并播放幕布。 */
export function setLang(lang: Lang, persist: boolean): void {
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* 隐私模式下写不进去也不影响本次切换 */
    }
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const curtain = el<HTMLElement>('#curtain');

  if (persist && !reduced && curtain) {
    const sub = el<HTMLElement>('#curtainSub');
    if (sub) sub.textContent = lang === 'en' ? 'Switching…' : '正在切换…';

    curtainBusy = true;
    curtain.classList.add('curtain-run');

    /* 前层 0.09s 延迟 + 0.5s 升到位 = 双层都盖满的时刻 */
    window.setTimeout(() => render(lang), 590);
    window.setTimeout(() => {
      curtain.classList.remove('curtain-run');
      curtainBusy = false;
    }, 1160);
    return;
  }

  render(lang);
}

/** 首屏：沿用 pre-paint 脚本从 localStorage 恢复出来的语言。 */
export function initLang(): void {
  render(getLang());
}

export function toggleLang(): void {
  if (curtainBusy) return;
  setLang(getLang() === 'en' ? 'zh' : 'en', true);
}
