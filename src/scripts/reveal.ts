/* 滚动渐入：进入视口后加 .visible，只播一次。
   .reveal 的初始隐藏挂在 html.js 上（由 head 的内联脚本添加），
   所以脚本没跑时正文保持原生可见。 */

export function initReveal(): void {
  const targets = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));

  /* 老浏览器没有 IntersectionObserver 时直接全部显形；
     顺带把这层异常挡住，别让它把后面的邮箱、灯箱、爱心一起带走。 */
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('visible'));
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).classList.add('visible');
        observer.unobserve(entry.target);
      });
    },
    {
      /* 只在目标进入视口约 8% 之后才开演 */
      threshold: 0,
      rootMargin: '0px 0px -8% 0px',
    },
  );

  targets.forEach((el) => observer.observe(el));
}
