import {createDismissableLayer} from '../../interaction/dismissable-layer';
import {FOCUSABLE_SELECTOR} from '../../interaction/focus-scope';
import {watchFloatingPosition, type FloatingPlacement} from '../../interaction/floating-position';

const descriptionTokens = (trigger: Element) => (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);

export function attachTooltip(trigger: HTMLElement, tooltip: HTMLElement, placement: FloatingPlacement, gap: number, dismiss: () => void): () => void {
    const position = watchFloatingPosition(tooltip, trigger, {
        placement, gap,
        onPosition(next) {
            for (const side of ['top', 'bottom', 'left', 'right']) tooltip.classList.toggle(`tooltip-content-${side}`, next === side);
        },
    });
    const updateDescription = () => {
        const tokens = descriptionTokens(trigger);
        if (!tokens.includes(tooltip.id)) trigger.setAttribute('aria-describedby', [...tokens, tooltip.id].join(' '));
    };
    updateDescription();
    const Observer = trigger.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer && new Observer(updateDescription);
    observer?.observe(trigger, {attributeFilter: ['aria-describedby']});
    const layer = createDismissableLayer({
        owner: trigger.ownerDocument,
        contains: (_, path) => path.includes(trigger) || path.includes(tooltip),
        onDismiss: dismiss,
    });
    return () => {
        observer?.disconnect();
        const tokens = descriptionTokens(trigger);
        if (tokens.includes(tooltip.id)) {
            const remaining = tokens.filter(token => token !== tooltip.id);
            if (remaining.length) trigger.setAttribute('aria-describedby', remaining.join(' '));
            else trigger.removeAttribute('aria-describedby');
        }
        layer();
        position();
    };
}

export function bindTooltipTrigger(root: HTMLElement, setTrigger: (trigger: HTMLElement | null) => void) {
    let trigger: HTMLElement | null = null;
    let hovered = false;
    let focused = false;
    let hoveringTooltip = false;
    let touch = false;
    let timeout: number | undefined;
    const view = root.ownerDocument.defaultView;
    const primary = () => root.matches(FOCUSABLE_SELECTOR)
        ? root : root.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? root.firstElementChild as HTMLElement | null ?? root;

    const update = (next: HTMLElement | null) => {
        view?.clearTimeout(timeout);
        if (trigger === next) return;
        trigger = next;
        setTrigger(next);
    };
    const hide = () => {
        touch = false;
        hoveringTooltip = false;
        update(null);
    };
    const scheduleHide = () => {
        if (hovered || focused || hoveringTooltip || touch) return;
        view?.clearTimeout(timeout);
        timeout = view?.setTimeout(() => update(null), 100);
    };
    const onEnter = () => {
        hovered = true;
        update(focused && trigger ? trigger : primary());
    };
    const onLeave = () => {
        hovered = false;
        scheduleHide();
    };
    const onFocus = (event: FocusEvent) => {
        const target = event.target as HTMLElement | null;
        if (!target || target.nodeType !== 1) return;
        focused = true;
        update(target);
    };
    const onBlur = (event: FocusEvent) => {
        if (event.relatedTarget && root.contains(event.relatedTarget as Node)) return;
        focused = false;
        if (!hovered && !hoveringTooltip && !touch) update(null);
    };
    const onPointer = (event: PointerEvent) => {
        if (event.pointerType !== 'touch') return;
        touch = true;
        update(primary());
    };
    root.addEventListener('mouseenter', onEnter);
    root.addEventListener('mouseleave', onLeave);
    root.addEventListener('focus', onFocus, true);
    root.addEventListener('blur', onBlur, true);
    root.addEventListener('pointerdown', onPointer);

    return {
        hide,
        bindSurface(surface: HTMLElement) {
            const enter = () => {
                hoveringTooltip = true;
                view?.clearTimeout(timeout);
            };
            const leave = () => {
                hoveringTooltip = false;
                scheduleHide();
            };
            surface.addEventListener('mouseenter', enter);
            surface.addEventListener('mouseleave', leave);
            return () => {
                surface.removeEventListener('mouseenter', enter);
                surface.removeEventListener('mouseleave', leave);
                hoveringTooltip = false;
            };
        },
        destroy() {
            view?.clearTimeout(timeout);
            root.removeEventListener('mouseenter', onEnter);
            root.removeEventListener('mouseleave', onLeave);
            root.removeEventListener('focus', onFocus, true);
            root.removeEventListener('blur', onBlur, true);
            root.removeEventListener('pointerdown', onPointer);
        },
    };
}
