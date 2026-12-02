import { useEffect, useRef } from 'react';

/* 摄影页的灯箱：原生 <dialog> + showModal，焦点陷阱由浏览器负责。
   不支持 showModal 时直接不接管，链接仍是可用的原图链接。 */

export default function PhotoDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== 'function') return;

    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-lightbox]'));

    const onClick = (event: MouseEvent): void => {
      const link = event.currentTarget as HTMLAnchorElement;
      const thumbnail = link.querySelector('img');
      if (!thumbnail) return;
      event.preventDefault();

      lastTriggerRef.current = link;
      if (imageRef.current) {
        imageRef.current.src = link.href;
        imageRef.current.alt = thumbnail.alt;
      }
      if (captionRef.current) {
        captionRef.current.textContent = link.dataset.caption || thumbnail.alt;
      }

      dialog.showModal();
      document.body.classList.add('dialog-open');
      closeRef.current?.focus();
    };

    const onClose = (): void => {
      document.body.classList.remove('dialog-open');
      imageRef.current?.removeAttribute('src');
      if (imageRef.current) imageRef.current.alt = '';
      if (captionRef.current) captionRef.current.textContent = '';
      lastTriggerRef.current?.focus();
      lastTriggerRef.current = null;
    };

    links.forEach((link) => link.addEventListener('click', onClick));
    dialog.addEventListener('close', onClose);

    return () => {
      links.forEach((link) => link.removeEventListener('click', onClick));
      dialog.removeEventListener('close', onClose);
    };
  }, []);

  return (
    <dialog className="photo-dialog" id="photo-dialog" aria-labelledby="photo-dialog-title" ref={dialogRef}>
      <div className="dialog-inner">
        <h2 className="sr-only" id="photo-dialog-title">
          图片预览
        </h2>
        <button
          className="dialog-close"
          type="button"
          data-dialog-close
          ref={closeRef}
          onClick={() => dialogRef.current?.close()}
        >
          关闭
        </button>
        <img id="dialog-image" ref={imageRef} alt="" />
        <p className="dialog-caption" id="dialog-caption" ref={captionRef} />
      </div>
    </dialog>
  );
}
