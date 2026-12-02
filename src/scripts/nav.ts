/* 导航滚动态与移动端菜单。 */

function menuLabel(open: boolean): string {
  const isEn = document.documentElement.getAttribute('lang') === 'en';
  if (open) return isEn ? 'Close menu' : '关闭菜单';
  return isEn ? 'Open menu' : '打开菜单';
}

export function initNav(): void {
  const nav = document.getElementById('nav');
  if (nav) {
    window.addEventListener(
      'scroll',
      () => {
        nav.classList.toggle('scrolled', window.scrollY > 8);
      },
      { passive: true },
    );
  }

  const button = document.getElementById('hamburger');
  const menu = document.getElementById('navMenu');
  if (!button || !menu) return;

  button.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    button.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', menuLabel(open));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      button.classList.remove('open');
      button.setAttribute('aria-expanded', 'false');
    });
  });
}
