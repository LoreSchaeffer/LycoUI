import {computeFloatingPosition, type Rect} from '../../interaction/floating-position';

export const menuSelector = '[role="menu"]';
const itemSelector = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

export function isMenuItemDisabled(item: HTMLElement): boolean {
    return item.matches(':disabled, [aria-disabled="true"], .is-disabled') || !!item.closest('[hidden], [inert]');
}

export function menuItemAt(target: EventTarget | null, surface: HTMLElement): HTMLElement | null {
    if (!target || (target as Node).nodeType !== 1) return null;
    const item = (target as Element).closest<HTMLElement>(itemSelector);
    return item?.closest(menuSelector) === surface ? item : null;
}

export function menuItems(surface: HTMLElement): HTMLElement[] {
    return Array.from(surface.querySelectorAll<HTMLElement>(itemSelector)).filter(item => item.closest(menuSelector) === surface);
}

export function focusMenuTrigger(trigger: HTMLElement): void {
    const temporaryTabIndex = !trigger.hasAttribute('tabindex') && trigger.tabIndex < 0;
    if (temporaryTabIndex) trigger.tabIndex = -1;
    trigger.focus({preventScroll: true});
    if (temporaryTabIndex) trigger.removeAttribute('tabindex');
}

export class MenuTree {
    private readonly surfaces = new Set<HTMLElement>();
    private readonly submenus = new Map<HTMLElement, () => void>();
    private readonly branches = new Map<HTMLElement, {trigger: HTMLElement; close: () => void}>();

    register(surface: HTMLElement): () => void {
        this.surfaces.add(surface);
        return () => {
            this.closeBranch(surface);
            this.surfaces.delete(surface);
        };
    }

    registerSubmenu(trigger: HTMLElement, open: () => void): () => void {
        this.submenus.set(trigger, open);
        return () => this.submenus.delete(trigger);
    }

    openBranch(trigger: HTMLElement, close: () => void): void {
        const parent = trigger.closest<HTMLElement>(menuSelector);
        if (!parent || this.branches.get(parent)?.trigger === trigger) return;
        this.closeBranch(parent);
        this.branches.set(parent, {trigger, close});
    }

    closeBranch(surface: HTMLElement): void {
        const branch = this.branches.get(surface);
        this.branches.delete(surface);
        branch?.close();
    }

    move(surface: HTMLElement, item: HTMLElement | null, focus = true): void {
        if (this.branches.get(surface)?.trigger !== item) this.closeBranch(surface);
        for (const candidate of menuItems(surface)) candidate.tabIndex = candidate === item ? 0 : -1;
        if (focus) (item ?? surface).focus();
    }

    edge(surface: HTMLElement, last = false, focus = true): void {
        const enabled = menuItems(surface).filter(item => !isMenuItemDisabled(item));
        this.move(surface, (last ? enabled.at(-1) : enabled[0]) ?? null, focus);
    }

    key(event: Pick<KeyboardEvent, 'target' | 'key' | 'defaultPrevented' | 'preventDefault' | 'stopPropagation'>, surface: HTMLElement, close: () => void, tab: () => void, submenu = false): void {
        const item = menuItemAt(event.target, surface);
        if (event.defaultPrevented || (!item && event.target !== surface)) return;
        const rtl = surface.ownerDocument.defaultView?.getComputedStyle(surface).direction === 'rtl';
        const openKey = rtl ? 'ArrowLeft' : 'ArrowRight';
        const closeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
        const command = item && !isMenuItemDisabled(item) ? this.submenus.get(item) : undefined;
        const key = event.key;
        if (key === 'Tab') {
            event.stopPropagation();
            tab();
            return;
        }
        if (key === 'Escape' || (submenu && key === closeKey)) close();
        else if (key === openKey && command) command();
        else if ((key === 'Enter' || key === ' ') && item && !isMenuItemDisabled(item)) item.click();
        else if (key === 'Home' || key === 'End') this.edge(surface, key === 'End');
        else if (key === 'ArrowDown' || key === 'ArrowUp') {
            const enabled = menuItems(surface).filter(candidate => !isMenuItemDisabled(candidate));
            const index = item ? enabled.indexOf(item) : -1;
            const direction = key === 'ArrowDown' ? 1 : -1;
            const next = index < 0 && direction < 0 ? enabled.at(-1) : enabled[(index + direction + enabled.length) % enabled.length];
            this.move(surface, next ?? null);
        } else return;
        event.preventDefault();
        event.stopPropagation();
    }

    dismissOutside(trigger: HTMLElement | null, onDismiss: () => void): () => void {
        const doc = trigger?.ownerDocument ?? this.surfaces.values().next().value?.ownerDocument;
        if (!doc) return () => {};
        const outside = (event: Event) => {
            const path = event.composedPath();
            if ((trigger && path.includes(trigger)) || [...this.surfaces].some(surface => path.includes(surface))) return;
            onDismiss();
        };
        const pointerEvent = doc.defaultView && 'PointerEvent' in doc.defaultView ? 'pointerdown' : 'mousedown';
        doc.addEventListener(pointerEvent, outside, true);
        doc.addEventListener('focusin', outside, true);
        return () => {
            doc.removeEventListener(pointerEvent, outside, true);
            doc.removeEventListener('focusin', outside, true);
        };
    }
}

export type MenuAnchor = HTMLElement | Rect;

export function menuPortalHost(anchor: HTMLElement | null): HTMLElement {
    return anchor?.closest('dialog') ?? anchor?.ownerDocument.body ?? document.body;
}

function viewportRect(doc: Document): Rect {
    const view = doc.defaultView;
    const visual = view?.visualViewport;
    return {
        top: visual?.offsetTop ?? 0,
        left: visual?.offsetLeft ?? 0,
        width: visual?.width ?? (doc.documentElement.clientWidth || view?.innerWidth || 0),
        height: visual?.height ?? (doc.documentElement.clientHeight || view?.innerHeight || 0),
    };
}

function menuPosition(anchor: Rect, surface: Rect, viewport: Rect, direction: 'ltr' | 'rtl', side: boolean) {
    const gutter = 8;
    if (!side) return computeFloatingPosition({anchor, surface, viewport, direction, placement: 'bottom', gap: anchor.height ? 4 : 0, gutter, align: 'start'});
    const maxWidth = Math.max(0, viewport.width - gutter * 2);
    const maxHeight = Math.max(0, viewport.height - gutter * 2);
    const width = Math.min(surface.width, maxWidth);
    const height = Math.min(surface.height, maxHeight);
    const minLeft = viewport.left + gutter;
    const maxRight = viewport.left + viewport.width - gutter;
    const after = maxRight - anchor.left - anchor.width;
    const before = anchor.left - minLeft;
    const right = direction === 'rtl' ? before < width && after > before : !(after < width && before > after);
    const preferredLeft = right ? anchor.left + anchor.width : anchor.left - width;
    return {
        left: Math.max(minLeft, Math.min(preferredLeft, maxRight - width)),
        top: Math.max(viewport.top + gutter, Math.min(anchor.top, viewport.top + viewport.height - gutter - height)),
        maxWidth,
        maxHeight,
    };
}

export function watchMenuPosition(surface: HTMLElement, anchor: MenuAnchor, side = false, directionFrom?: HTMLElement | null): () => void {
    const doc = surface.ownerDocument;
    const view = doc.defaultView;
    const visual = view?.visualViewport;
    const update = () => {
        const viewport = viewportRect(doc);
        const rect = 'getBoundingClientRect' in anchor ? anchor.getBoundingClientRect() : anchor;
        const direction = view?.getComputedStyle(directionFrom ?? ('getBoundingClientRect' in anchor ? anchor : surface)).direction === 'rtl' ? 'rtl' : 'ltr';
        surface.style.direction = direction;
        surface.style.setProperty('--lyco-menu-max-width', `${Math.max(0, viewport.width - 16)}px`);
        const box = surface.getBoundingClientRect();
        const size = {
            ...box,
            width: Math.max(box.width, surface.scrollWidth + surface.offsetWidth - surface.clientWidth),
            height: Math.max(box.height, surface.scrollHeight + surface.offsetHeight - surface.clientHeight),
        };
        const position = menuPosition(rect, size, viewport, direction, side);
        Object.assign(surface.style, {position: 'fixed', top: `${position.top}px`, left: `${position.left}px`, maxHeight: `${position.maxHeight}px`, maxWidth: `${position.maxWidth}px`, overflow: 'auto'});
    };
    update();
    view?.addEventListener('scroll', update, true);
    view?.addEventListener('resize', update);
    visual?.addEventListener('scroll', update);
    visual?.addEventListener('resize', update);
    return () => {
        view?.removeEventListener('scroll', update, true);
        view?.removeEventListener('resize', update);
        visual?.removeEventListener('scroll', update);
        visual?.removeEventListener('resize', update);
    };
}
