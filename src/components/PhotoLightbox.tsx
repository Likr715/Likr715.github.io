import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

import { I18N } from '../data/i18n';
import type { Lang } from '../data/i18n';
import { getLang, getServerLang, subscribeLang } from '../scripts/lang-store';

interface Photo {
  full: string;
  thumb: string;
  alt: string;
  altKey: string | null;
  titleKey: string | null;
}

function altText(photo: Photo, lang: Lang): string {
  const entry = photo.altKey ? I18N[photo.altKey] : undefined;
  return entry ? entry[lang] : photo.alt;
}

function captionText(photo: Photo | null, lang: Lang): string {
  if (!photo || !photo.titleKey) return '';
  const entry = I18N[photo.titleKey];
  return entry ? entry[lang] : '';
}

export default function PhotoLightbox() {
  const lang = useSyncExternalStore(subscribeLang, getLang, getServerLang);

  /* photo / displaySrc 在关闭后刻意保留：淡出的 0.28s 里画面还在，
     清掉会变成一块空白。isOpen 只控制显隐。 */
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [displaySrc, setDisplaySrc] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const pendingFullRef = useRef('');
  const sequenceRef = useRef(0);

  /* 手势关闭：按住图片往下拖，超过阈值就关，否则弹回。
     用独立的 translate 属性承载位移，transform 留给进场的缩放，两者互不覆盖。 */
  const dragRef = useRef<{ startY: number; dy: number } | null>(null);
  const DRAG_CLOSE_PX = 90;

  /* 遮罩是 fixed，量不到滚动条那 15px，宽度由这个变量补齐 */
  const syncGutter = useCallback(() => {
    const gutter = Math.max(0, window.innerWidth - document.body.clientWidth);
    document.documentElement.style.setProperty('--lb-gutter', `${gutter}px`);
  }, []);

  useEffect(() => {
    syncGutter();
    window.addEventListener('resize', syncGutter);
    return () => window.removeEventListener('resize', syncGutter);
  }, [syncGutter]);

  const openPhoto = useCallback((next: Photo, trigger: Element | null) => {
    lastFocusRef.current =
      trigger instanceof HTMLElement ? trigger : (document.activeElement as HTMLElement | null);

    setPhoto(next);
    /* 先铺已缓存的缩略图，原图到了再换 */
    setDisplaySrc(next.thumb);
    setIsOpen(true);

    /* 上一次可能是拖到一半关掉的，进场前把拖拽留下的内联样式清干净 */
    if (imgRef.current) {
      imgRef.current.style.translate = '';
      imgRef.current.style.opacity = '';
      imgRef.current.style.transition = '';
    }

    const sequence = ++sequenceRef.current;
    pendingFullRef.current = next.full;

    if (next.full && next.full !== next.thumb) {
      const probe = new Image();
      probe.onload = () => {
        if (sequenceRef.current === sequence && pendingFullRef.current === next.full) {
          setDisplaySrc(next.full);
        }
      };
      probe.src = next.full;
    }
  }, []);

  const close = useCallback(() => {
    pendingFullRef.current = '';
    setIsOpen(false);
  }, []);

  /* ---- 手势关闭：向下拖动超过 90px 就关，否则弹回 ---- */
  function onPointerDown(event: ReactPointerEvent<HTMLImageElement>): void {
    if (!isOpen) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    dragRef.current = { startY: event.clientY, dy: 0 };
    const img = event.currentTarget;
    img.style.transition = 'none';
    try {
      img.setPointerCapture(event.pointerId);
    } catch {
      /* 合成事件没有真实 pointerId 时忽略 */
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLImageElement>): void {
    const drag = dragRef.current;
    if (!drag) return;

    drag.dy = Math.max(0, event.clientY - drag.startY);
    const img = event.currentTarget;
    img.style.translate = `0 ${drag.dy}px`;
    img.style.opacity = String(Math.min(1, Math.max(0.3, 1 - drag.dy / 320)));
  }

  function endDrag(event: ReactPointerEvent<HTMLImageElement>, commit: boolean): void {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;

    /* 清空内联样式，交回 CSS 的 .24s 过渡弹回原位 */
    const img = event.currentTarget;
    img.style.transition = '';
    img.style.translate = '';
    img.style.opacity = '';

    if (commit && drag.dy > DRAG_CLOSE_PX) close();
  }

  /* 打开期间：锁滚动、背景 inert、阴影槽位、焦点与键盘 */
  useEffect(() => {
    if (!isOpen) return;
    const box = boxRef.current;
    if (!box) return;

    document.documentElement.classList.add('lb-open');
    document.body.style.overflow = 'hidden';
    syncGutter();

    /* inert 冻结背景（不支持的浏览器靠下面的 Tab 循环兜底）。
       注意岛被包在 <astro-island> 里：box 不是 body 的直接子节点，
       所以要跳过「包含 box 的那一个」，否则会把灯箱自己一起冻住。 */
    const inerted: HTMLElement[] = [];
    Array.from(document.body.children).forEach((el) => {
      const node = el as HTMLElement;
      if (node.contains(box) || node.tagName === 'SCRIPT' || node.hasAttribute('inert')) return;
      node.setAttribute('inert', '');
      inerted.push(node);
    });

    /* 关闭按钮基态是 visibility: hidden，先强制样式刷新再聚焦 */
    void box.offsetWidth;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusables = box.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) {
        event.preventDefault();
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !box.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !box.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('lb-open');
      document.body.style.overflow = '';
      inerted.forEach((node) => node.removeAttribute('inert'));
      /* 背景解除 inert 之后再把焦点还给缩略图，否则焦点落不进去 */
      lastFocusRef.current?.focus();
    };
  }, [isOpen, close, syncGutter]);

  /* 缩略图网格：点击委托 + 悬停预取。网格是静态标记，只在挂载时接一次。 */
  useEffect(() => {
    const grid = document.getElementById('photoGrid');
    if (!grid) return;

    const openFromLink = (link: HTMLAnchorElement): void => {
      const thumb = link.querySelector('img');
      if (!thumb) return;
      openPhoto(
        {
          full: link.getAttribute('href') || thumb.src,
          thumb: thumb.currentSrc || thumb.getAttribute('src') || '',
          alt: thumb.alt,
          altKey: thumb.getAttribute('data-i18n-photo-alt'),
          titleKey: thumb.getAttribute('data-i18n-photo-title'),
        },
        link,
      );
    };

    const onClick = (event: MouseEvent): void => {
      /* 中键与修饰键交给浏览器原生：新标签打开原图 */
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element | null;
      const link = target?.closest?.('a.photo-link') as HTMLAnchorElement | null;
      if (!link || !grid.contains(link)) return;
      event.preventDefault();
      openFromLink(link);
    };

    const links = Array.from(grid.querySelectorAll<HTMLAnchorElement>('a.photo-link'));
    const prefetch = (link: HTMLAnchorElement): void => {
      if (link.dataset.prefetched === '1') return;
      const href = link.getAttribute('href');
      if (!href) return;
      link.dataset.prefetched = '1';
      new Image().src = href;
    };
    const onEnter = (event: Event): void => {
      const link = (event.currentTarget as HTMLAnchorElement);
      prefetch(link);
    };

    grid.addEventListener('click', onClick);
    links.forEach((link) => {
      link.addEventListener('mouseenter', onEnter);
      link.addEventListener('focus', onEnter);
    });

    return () => {
      grid.removeEventListener('click', onClick);
      links.forEach((link) => {
        link.removeEventListener('mouseenter', onEnter);
        link.removeEventListener('focus', onEnter);
      });
    };
  }, [openPhoto]);

  return (
    <div
      ref={boxRef}
      className={isOpen ? 'lightbox open' : 'lightbox'}
      id="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={I18N['lightbox.label'][lang]}
      aria-hidden={!isOpen}
    >
      <button
        ref={closeRef}
        type="button"
        className="lightbox-close"
        id="lightboxClose"
        aria-label={I18N['lightbox.close'][lang]}
        onClick={close}
      >
        ×
      </button>
      <figure className="lightbox-figure">
        <img
          ref={imgRef}
          className="lightbox-img"
          id="lightboxImg"
          src={displaySrc || undefined}
          alt={photo ? altText(photo, lang) : ''}
          draggable={false}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => endDrag(event, true)}
          onPointerCancel={(event) => endDrag(event, false)}
        />
        <figcaption className="lightbox-caption" id="lightboxCaption">
          {captionText(photo, lang)}
        </figcaption>
      </figure>
    </div>
  );
}
