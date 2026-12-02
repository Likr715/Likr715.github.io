/* 点击爱心：仅桌面指针设备，颜色跟随主题 --accent。 */

interface Heart {
  el: HTMLSpanElement;
  x: number;
  y: number;
  scale: number;
  alpha: number;
  vy: number;
}

export function initHearts(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const hearts: Heart[] = [];
  let frame: number | null = null;

  function tick(): void {
    for (let i = hearts.length - 1; i >= 0; i--) {
      const heart = hearts[i];
      if (!heart) continue;

      heart.y -= heart.vy;
      heart.vy *= 0.99;
      heart.scale += 0.004;
      heart.alpha -= 0.013;

      if (heart.alpha <= 0) {
        heart.el.remove();
        hearts.splice(i, 1);
        continue;
      }

      heart.el.style.transform =
        `translate(${heart.x}px,${heart.y}px) translate(-50%,-50%) rotate(45deg) scale(${heart.scale})`;
      heart.el.style.opacity = String(heart.alpha);
    }

    frame = hearts.length ? requestAnimationFrame(tick) : null;
  }

  function spawn(x: number, y: number): void {
    const el = document.createElement('span');
    el.className = 'click-heart';
    document.body.appendChild(el);
    hearts.push({ el, x, y, scale: 1, alpha: 1, vy: 1 });
    if (frame === null) frame = requestAnimationFrame(tick);
  }

  /* 灯箱开着时不撒：节点挂 body 上会被 z-index 400 的遮罩挡住 */
  document.addEventListener('click', (event) => {
    const box = document.getElementById('lightbox');
    if (box && box.classList.contains('open')) return;
    spawn(event.clientX, event.clientY);
  });
}
