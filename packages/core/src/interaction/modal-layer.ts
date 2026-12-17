import {getFocusableElements, isVisibleFocusTarget, trapFocus} from './focus-scope';
import {lockBodyScroll} from './body-scroll-lock';
import {createDismissableLayer} from './dismissable-layer';

export interface ModalLayerOptions {
  root: HTMLElement;
  initialFocus?: HTMLElement;
  returnFocus?: HTMLElement;
  deferReturnFocus?: boolean;
  trap?: boolean;
  onEscape?: () => void;
  onOpen?: () => void;
  onClose?: () => void;
}

const modalRoots = new WeakMap<Document, HTMLElement[]>();

export function openModalLayer({
  root, initialFocus, returnFocus, deferReturnFocus, trap = true, onEscape, onOpen, onClose,
}: ModalLayerOptions): () => void {
  const owner = root.ownerDocument;
  const dialog = root as HTMLDialogElement;
  const isDialog = root.localName === 'dialog';
  const native = isDialog && typeof dialog.showModal === 'function';
  const stack = modalRoots.get(owner) ?? [];
  stack.push(root);
  modalRoots.set(owner, stack);
  const releaseLayer = createDismissableLayer({
    owner,
    contains: target => root.contains(target),
    pointer: false,
    escape: !native && Boolean(onEscape),
    onDismiss: () => onEscape?.(),
  });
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

  const onFocus = (event: FocusEvent) => {
    if (stack[stack.length - 1] === root && !root.contains(event.target as Node)) focusFirst();
  };
  const onKey = (event: KeyboardEvent) => {
    if (stack[stack.length - 1] === root) trapFocus(event, root);
  };
  if (trap) {
    if (!native) owner.addEventListener('focusin', onFocus);
    owner.addEventListener('keydown', onKey);
  }

  let closed = false;
  queueMicrotask(() => {
    if (!closed && stack[stack.length - 1] === root) focusFirst();
  });

  return () => {
    if (closed) return;
    closed = true;
    const wasTop = stack[stack.length - 1] === root;
    owner.removeEventListener('focusin', onFocus);
    owner.removeEventListener('keydown', onKey);
    stack.splice(stack.lastIndexOf(root), 1);
    if (stack.length === 0) modalRoots.delete(owner);
    releaseLayer();
    if (dialog.open && native && typeof dialog.close === 'function') dialog.close();
    else root.removeAttribute('open');
    releaseBodyScroll();
    onClose?.();
    if (wasTop && returnFocus) {
      if (deferReturnFocus) {
        const nextLayer = stack.at(-1);
        // React can restore pre-commit focus after a drawer's layout-effect cleanup.
        queueMicrotask(() => {
          const active = owner.activeElement;
          if (modalRoots.get(owner)?.at(-1) === nextLayer && (active === owner.body || root.contains(active))
              && returnFocus.isConnected && isVisibleFocusTarget(returnFocus)) returnFocus.focus({preventScroll: true});
        });
      } else if (returnFocus.isConnected && isVisibleFocusTarget(returnFocus)) returnFocus.focus({preventScroll: true});
    }
  };
}
