/* 作品集子站的原生行为：Hero 视频、邮箱拼接、窄屏摄影轨道的焦点对齐。
   摄影页的灯箱已改成 PhotoDialog 岛，不在这里。 */

function initHeroVideo(): void {
  const video = document.querySelector<HTMLVideoElement>('[data-hero-bg]');
  if (!video) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.pause();
    video.removeAttribute('autoplay');
    return;
  }

  const play = (): void => {
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  };

  if (!('IntersectionObserver' in window)) {
    play();
    return;
  }

  /* 滚出视口就暂停，不为看不见的像素持续解码 */
  new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) play();
      else video.pause();
    });
  }).observe(video);
}

function initMailLinks(): void {
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-mail-link]');
  if (!links.length) return;

  /* 地址只在运行时拼接，源码里不保留完整连续地址 */
  const parts = ['26krli', 'stu.edu', 'cn'];
  const address = parts[0] + '@' + parts[1] + '.' + parts[2];

  links.forEach((link) => {
    link.href = 'mai' + 'lto:' + address;
    link.hidden = false;
  });
}

function initPhotoRail(): void {
  const rail = document.querySelector<HTMLElement>('.photo-gallery');
  if (!rail) return;

  rail.addEventListener('focusin', (event) => {
    const target = event.target as Element | null;
    const item = target?.closest?.('.photo-item');
    if (!item || rail.scrollWidth <= rail.clientWidth + 1) return;

    /* 鼠标点开也会触发 focus，但不是键盘导航，不跟着滚 */
    if (target && target.matches) {
      try {
        if (!target.matches(':focus-visible')) return;
      } catch {
        /* 不支持该选择器时按键盘处理 */
      }
    }

    item.scrollIntoView({
      inline: 'start',
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  });
}

export function initPortfolio(): void {
  initHeroVideo();
  initMailLinks();
  initPhotoRail();
}
