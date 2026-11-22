import {FOCUSABLE_SELECTOR} from './focus-scope';

/** Keeps duplicate display content out of the tab order when native inert is missing. */
export function applyInertFallback(root: HTMLElement): () => void {
    if (Reflect.has(root, 'inert')) return () => {};
    const tabStops = new Map<HTMLElement, string | null>();
    const disableTabStops = () => {
        for (const element of root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) {
            if (element.tabIndex < 0 || tabStops.has(element)) continue;
            tabStops.set(element, element.getAttribute('tabindex'));
            element.tabIndex = -1;
        }
    };
    disableTabStops();
    const Observer = root.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer && new Observer(disableTabStops);
    observer?.observe(root, {subtree: true, childList: true});
    return () => {
        observer?.disconnect();
        for (const [element, tabIndex] of tabStops) {
            if (element.getAttribute('tabindex') !== '-1') continue;
            if (tabIndex === null) element.removeAttribute('tabindex');
            else element.setAttribute('tabindex', tabIndex);
        }
    };
}
