import {getFocusableElements, isVisibleFocusTarget, trapFocus} from './focus-scope';
import {lockBodyScroll} from './body-scroll-lock';

export interface ModalLayerOptions {
  root: HTMLElement;
  initialFocus?: HTMLElement;
  returnFocus?: HTMLElement;
  onOpen?: () => void;
  onClose?: () => void;
}

const fallbackDialogs = new WeakMap<Document, HTMLElement[]>();

export function openModalLayer({root, initialFocus, returnFocus, onOpen, onClose}: ModalLayerOptions): () => void {
  const owner = root.ownerDocument;
  const dialog = root as HTMLDialogElement;
  const isDialog = root.localName === 'dialog';
  const native = isDialog && typeof dialog.showModal === 'function';
  if (native && !dialog.open) {
    // The browser records the active element when showModal runs. A click in an iframe can leave only its document focused.
    if (returnFocus?.ownerDocument === owner && returnFocus.isConnected && returnFocus !== owner.activeElement
        && !root.contains(returnFocus) && isVisibleFocusTarget(returnFocus)) {
      returnFocus.focus({preventScroll: true});
    }
    dialog.showModal();
  } else root.setAttribute('open', '');
  const releaseBodyScroll = lockBodyScroll(owner);
  onOpen?.();

  const focusFirst = () => {
    const preferred = initialFocus ?? root.querySelector<HTMLElement>('[autofocus], [data-lyco-initial-focus]');
    const target = preferred && isVisibleFocusTarget(preferred) ? preferred : getFocusableElements(root)[0];
    (target ?? root).focus({preventScroll: true});
  };

  const fallback = isDialog && !native;
  const stack = fallbackDialogs.get(owner) ?? [];
  const onFocus = (event: FocusEvent) => {
    if (stack[stack.length - 1] === root && !root.contains(event.target as Node)) focusFirst();
  };
  const onKey = (event: KeyboardEvent) => {
    if (stack[stack.length - 1] === root) trapFocus(event, root);
  };
  if (fallback) {
    stack.push(root);
    fallbackDialogs.set(owner, stack);
    owner.addEventListener('focusin', onFocus);
    owner.addEventListener('keydown', onKey);
  }

  let closed = false;
  queueMicrotask(() => {
    if (!closed && (!fallback || stack[stack.length - 1] === root)) focusFirst();
  });

  return () => {
    if (closed) return;
    closed = true;
    if (fallback) {
      owner.removeEventListener('focusin', onFocus);
      owner.removeEventListener('keydown', onKey);
      stack.splice(stack.lastIndexOf(root), 1);
      if (stack.length === 0) fallbackDialogs.delete(owner);
    }
    if (dialog.open && native && typeof dialog.close === 'function') dialog.close();
    else root.removeAttribute('open');
    releaseBodyScroll();
    onClose?.();
    returnFocus?.focus({preventScroll: true});
  };
}
