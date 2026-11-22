import {getFocusableElements} from '../../interaction/focus-scope';
import {openModalLayer} from '../../interaction/modal-layer';

const activeDrawers = new WeakMap<Document, HTMLElement[]>();

function canFocus(element: HTMLElement): boolean {
    return !element.matches(':disabled, input[type="hidden"]')
        && !element.closest('[hidden], [inert], [aria-hidden="true"]')
        && element.ownerDocument.defaultView?.getComputedStyle(element).visibility !== 'hidden';
}

function findItems(root: HTMLElement): HTMLElement[] {
    return getFocusableElements(root).filter(element => element.tabIndex >= 0 && canFocus(element));
}

function findReturnFocus(root: HTMLElement): HTMLElement | undefined {
    const document = root.ownerDocument;
    const active = document.activeElement;
    const controlsDrawer = (element: HTMLElement) => root.id && element.getAttribute('aria-controls')?.split(/\s+/).includes(root.id);
    const activeOutside = active instanceof HTMLElement && active !== document.body && !root.contains(active) && canFocus(active)
        ? active
        : undefined;
    if (activeOutside && controlsDrawer(activeOutside)) return activeOutside;
    const declared = root.id ? Array.from(document.querySelectorAll<HTMLElement>('[aria-controls]')).find(element =>
        !root.contains(element) && controlsDrawer(element) && canFocus(element)) : undefined;
    return declared ?? activeOutside;
}

export function openSidebarOverlay(root: HTMLElement, onDismiss: () => void, trigger?: HTMLElement): () => void {
    const document = root.ownerDocument;
    const drawers = activeDrawers.get(document) ?? [];
    drawers.push(root);
    activeDrawers.set(document, drawers);

    const preferred = root.querySelector<HTMLElement>('[autofocus], [data-lyco-initial-focus]');
    const initialFocus = preferred && canFocus(preferred) ? preferred : findItems(root)[0] ?? root;
    const returnFocus = trigger ?? findReturnFocus(root);
    const release = openModalLayer({root, initialFocus});

    const canHandle = (target: EventTarget | null) => drawers.at(-1) === root
        && (!(target instanceof Element) || !target.closest('dialog[open]') || root.contains(target));

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.defaultPrevented || !canHandle(event.target)) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            onDismiss();
            return;
        }
        if (event.key !== 'Tab') return;
        const items = findItems(root);
        const activeIndex = items.indexOf(document.activeElement as HTMLElement);
        if (activeIndex === -1 || (event.shiftKey ? activeIndex === 0 : activeIndex === items.length - 1)) {
            event.preventDefault();
            (event.shiftKey ? items.at(-1) ?? root : items[0] ?? root).focus();
        }
    };
    const onFocusIn = (event: FocusEvent) => {
        if (canHandle(event.target) && event.target instanceof Node && !root.contains(event.target)) {
            (findItems(root)[0] ?? root).focus();
        }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);

    return () => {
        const index = drawers.lastIndexOf(root);
        if (index === -1) return;
        const wasTop = index === drawers.length - 1;
        drawers.splice(index, 1);
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('focusin', onFocusIn);
        release();
        if (wasTop && returnFocus) {
            // React may restore its pre-commit focus after layout-effect cleanup.
            queueMicrotask(() => {
                const active = document.activeElement;
                if (!drawers.includes(root) && returnFocus.isConnected && canFocus(returnFocus)
                    && (active === document.body || root.contains(active))) {
                    returnFocus.focus();
                }
            });
        }
    };
}
