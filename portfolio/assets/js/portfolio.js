(function () {
  'use strict';

  /* Hero 背景动画：滚出视口就暂停，不为看不见的像素持续解码。
     自动播放被系统拦下（省电模式等）时静默失败，留在 poster 上即可。 */
  (function () {
    var video = document.querySelector('[data-hero-bg]');
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.pause();
      video.removeAttribute('autoplay');
      return;
    }
    function play() {
      var p = video.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
    if (!('IntersectionObserver' in window)) { play(); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) play();
        else video.pause();
      });
    }).observe(video);
  })();

  /* 校邮箱只在运行时拼接，HTML 与脚本中不保留完整连续地址。 */
  var mailLinks = document.querySelectorAll('[data-mail-link]');
  if (mailLinks.length) {
    var parts = ['26krli', 'stu.edu', 'cn'];
    var address = parts[0] + '@' + parts[1] + '.' + parts[2];
    mailLinks.forEach(function (link) {
      link.href = 'mai' + 'lto:' + address;
      link.hidden = false;
    });
  }

  /* 摄影大图：原生 dialog 渐进增强；不支持时保留原图链接。 */
  var dialog = document.getElementById('photo-dialog');
  var dialogImage = document.getElementById('dialog-image');
  var dialogCaption = document.getElementById('dialog-caption');
  var closeButton = dialog ? dialog.querySelector('[data-dialog-close]') : null;
  var photoLinks = document.querySelectorAll('[data-lightbox]');
  var supportsDialog = dialog && typeof dialog.showModal === 'function';

  if (!supportsDialog || !dialogImage || !dialogCaption || !closeButton || !photoLinks.length) return;

  var lastTrigger = null;

  function openPhoto(link) {
    var thumbnail = link.querySelector('img');
    if (!thumbnail) return;
    lastTrigger = link;
    dialogImage.src = link.href;
    dialogImage.alt = thumbnail.alt;
    dialogCaption.textContent = link.getAttribute('data-caption') || thumbnail.alt;
    dialog.showModal();
    document.body.classList.add('dialog-open');
    closeButton.focus();
  }

  photoLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      openPhoto(link);
    });
  });

  closeButton.addEventListener('click', function () {
    dialog.close();
  });

  dialog.addEventListener('close', function () {
    document.body.classList.remove('dialog-open');
    dialogImage.removeAttribute('src');
    dialogImage.alt = '';
    dialogCaption.textContent = '';
    if (lastTrigger) lastTrigger.focus();
    lastTrigger = null;
  });
})();
