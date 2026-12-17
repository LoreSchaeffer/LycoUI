import {applyInertFallback} from '../../interaction/inert-fallback';

export function manageAccordionPanel(panel: HTMLElement, header: HTMLButtonElement) {
    const view = panel.ownerDocument.defaultView;
    let open: boolean | undefined;
    let timeout: number | undefined;
    let releaseInert: (() => void) | undefined;
    panel.dataset.accordionManaged = '';

    const finishClose = () => {
        if (!open) panel.hidden = true;
        view?.clearTimeout(timeout);
    };
    const onTransitionEnd = (event: TransitionEvent) => {
        if (event.target === panel && event.propertyName === 'grid-template-rows') finishClose();
    };
    panel.addEventListener('transitionend', onTransitionEnd);

    return {
        setOpen(next: boolean) {
            if (next === open) return;
            const initial = open === undefined;
            open = next;
            view?.clearTimeout(timeout);
            panel.setAttribute('aria-hidden', String(!next));
            if (next) {
                releaseInert?.();
                releaseInert = undefined;
                panel.removeAttribute('inert');
                if (panel.hidden) {
                    panel.hidden = false;
                    // Establish the collapsed grid track before opening it.
                    panel.getBoundingClientRect();
                }
                panel.classList.add('is-expanded');
                return;
            }

            if (panel.contains(panel.ownerDocument.activeElement)) header.focus({preventScroll: true});
            panel.setAttribute('inert', '');
            releaseInert = applyInertFallback(panel);
            panel.classList.remove('is-expanded');
            const timeInMilliseconds = (value: string) => value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
            const duration = view?.getComputedStyle(panel).transitionDuration
                .split(',').map(timeInMilliseconds).filter(Number.isFinite);
            const wait = Math.max(0, ...(duration ?? []));
            if (initial || !wait || view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) finishClose();
            else timeout = view?.setTimeout(finishClose, wait + 34);
        },
        destroy() {
            view?.clearTimeout(timeout);
            releaseInert?.();
            panel.removeEventListener('transitionend', onTransitionEnd);
        },
    };
}
