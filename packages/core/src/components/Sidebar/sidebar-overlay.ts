import {isVisibleFocusTarget} from '../../interaction/focus-scope';
import {openModalLayer} from '../../interaction/modal-layer';

function findReturnFocus(root: HTMLElement): HTMLElement | undefined {
    const owner = root.ownerDocument;
    const active = owner.activeElement;
    const controlsDrawer = (element: HTMLElement) => root.id && element.getAttribute('aria-controls')?.split(/\s+/).includes(root.id);
    const activeOutside = active && 'focus' in active && active !== owner.body && !root.contains(active)
        && isVisibleFocusTarget(active as HTMLElement) ? active as HTMLElement : undefined;
    if (activeOutside && controlsDrawer(activeOutside)) return activeOutside;
    const declared = root.id ? [...owner.querySelectorAll<HTMLElement>('[aria-controls]')].find(element =>
        !root.contains(element) && controlsDrawer(element) && isVisibleFocusTarget(element)) : undefined;
    return declared ?? activeOutside;
}

export function openSidebarOverlay(root: HTMLElement, onDismiss: () => void, trigger?: HTMLElement): () => void {
    return openModalLayer({root, returnFocus: trigger ?? findReturnFocus(root), deferReturnFocus: true, onEscape: onDismiss});
}
