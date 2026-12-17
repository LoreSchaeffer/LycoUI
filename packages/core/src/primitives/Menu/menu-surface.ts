import {createDismissableLayer} from '../../interaction/dismissable-layer';
import {floatingPortalHost, watchFloatingPosition, type Rect} from '../../interaction/floating-position';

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
        return createDismissableLayer({
            owner: doc,
            contains: (_, path) => (trigger !== null && path.includes(trigger)) || [...this.surfaces].some(surface => path.includes(surface)),
            onDismiss,
            focus: true,
        });
    }
}

export type MenuAnchor = HTMLElement | Rect;

export function menuPortalHost(anchor: HTMLElement | null): HTMLElement {
    return anchor ? floatingPortalHost(anchor) : document.body;
}

export function watchMenuPosition(surface: HTMLElement, anchor: MenuAnchor, side = false, directionFrom?: HTMLElement | null): () => void {
    return watchFloatingPosition(surface, anchor, {
        placement: side ? 'inline-end' : 'bottom',
        gap: rect => side || !rect.height ? 0 : 4,
        align: 'start',
        directionFrom,
    });
}
