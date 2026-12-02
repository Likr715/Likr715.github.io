/* 页脚年份。 */

export function initFooter(): void {
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
}
