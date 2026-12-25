import { useEffect, useRef, useState, type RefObject } from 'react';
import './LessonImageViewer.css';

type Picture = { src: string; alt: string };
const selector = 'img,[data-zoom-src],[role="img"]';
const excluded =
  'a,button,input,label,summary,dialog,[onclick],[draggable=true],[role=button],[data-no-zoom],[aria-hidden=true]';

function pictureFor(el: HTMLElement): Picture | null {
  if (el.closest(excluded)) return null;
  const view = el.ownerDocument.defaultView;
  if (!view) return null;
  let source = el.dataset.zoomSrc;
  if (!source) {
    if (el.tagName === 'IMG') {
      const image = el as HTMLImageElement;
      // A sprite cropped by its parent is not a stand-alone illustration.
      if (image.style.width.endsWith('%') && parseFloat(image.style.width) > 100) return null;
      source = image.src || image.currentSrc;
    } else {
      const style = view.getComputedStyle(el);
      if (!['contain', 'cover', 'auto', '100% 100%'].includes(style.backgroundSize)) return null;
      source = style.backgroundImage.match(/^url\("([^"]+)"\)$/)?.[1];
    }
  }
  if (!source) return null;
  let url: URL;
  try {
    url = new URL(source, el.baseURI);
  } catch {
    return null;
  }
  if (!['https:', 'http:', 'blob:', 'data:'].includes(url.protocol)) return null;
  if (url.protocol === 'data:' && !url.href.startsWith('data:image/')) return null;
  return {
    src: url.href,
    alt: el.getAttribute('alt') || el.getAttribute('aria-label') || 'Иллюстрация к уроку',
  };
}

function watchPictures(root: HTMLElement, show: (picture: Picture) => void) {
  const frames = new Map<HTMLIFrameElement, () => void>();
  function attach(frame: HTMLIFrameElement) {
    if (frames.has(frame)) return;
    let disconnect: (() => void) | undefined;
    function connect() {
      disconnect?.();
      const body = frame.contentDocument?.body;
      if (body) disconnect = watchPictures(body, show);
    }
    connect();
    frame.addEventListener('load', connect);
    frames.set(frame, () => {
      frame.removeEventListener('load', connect);
      disconnect?.();
    });
  }
  function prepare(el: HTMLElement) {
    if (el.tagName === 'IFRAME') {
      attach(el as HTMLIFrameElement);
      return;
    }
    if (!el.matches(selector) || el.closest(excluded)) return;
    if (!el.dataset.zoomSrc && el.style.width.endsWith('%') && parseFloat(el.style.width) > 100)
      return;
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    if (!el.style.cursor) el.style.cursor = 'zoom-in';
  }
  function scan(node: Node) {
    if (node.nodeType !== 1) return;
    const element = node as HTMLElement;
    prepare(element);
    element.querySelectorAll<HTMLElement>(selector + ',iframe').forEach(prepare);
  }
  scan(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(scan);
    for (const [frame, cleanup] of frames)
      if (!root.contains(frame)) {
        cleanup();
        frames.delete(frame);
      }
  });
  observer.observe(root, { childList: true, subtree: true });
  function activate(event: MouseEvent | KeyboardEvent) {
    if (event.defaultPrevented || ('key' in event && !['Enter', ' '].includes(event.key))) return;
    const el = (event.target as Element)?.closest<HTMLElement>(selector);
    if (!el) return;
    const picture = pictureFor(el);
    if (!picture) return;
    event.preventDefault();
    show(picture);
  }
  root.addEventListener('click', activate);
  root.addEventListener('keydown', activate);
  return () => {
    observer.disconnect();
    frames.forEach((cleanup) => cleanup());
    root.removeEventListener('click', activate);
    root.removeEventListener('keydown', activate);
  };
}

export function LessonImageViewer({ panel }: { panel: RefObject<HTMLDivElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (panel.current) return watchPictures(panel.current, setPicture);
  }, [panel]);
  useEffect(() => {
    if (picture) dialog.current?.showModal();
  }, [picture]);
  return (
    <dialog
      ref={dialog}
      className="lesson-image-viewer"
      aria-label="Просмотр иллюстрации"
      onClose={() => {
        setPicture(null);
        setFailed(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
        ×
      </button>
      {picture &&
        (failed ? (
          <p>Не удалось загрузить иллюстрацию.</p>
        ) : (
          <img src={picture.src} alt={picture.alt} onError={() => setFailed(true)} />
        ))}
    </dialog>
  );
}
