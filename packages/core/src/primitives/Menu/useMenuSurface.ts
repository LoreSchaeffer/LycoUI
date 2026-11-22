import {useCallback, useLayoutEffect, useRef, useState, type HTMLAttributes, type RefObject} from 'react';
import {isMenuItemDisabled, menuItemAt, menuSelector, MenuTree, watchMenuPosition, type MenuAnchor} from './menu-surface';

export function menuSurfaceEvents<T extends HTMLElement>(tree: MenuTree, close: () => void, tab: () => void, submenu = false): HTMLAttributes<T> {
    return {
        onKeyDown: event => tree.key(event, event.currentTarget, close, tab, submenu),
        onFocus: event => {
            const item = menuItemAt(event.target, event.currentTarget);
            if (item && !isMenuItemDisabled(item)) tree.move(event.currentTarget, item, false);
        },
        onPointerOver: event => {
            const item = menuItemAt(event.target, event.currentTarget);
            if (event.pointerType === 'mouse' && item && !isMenuItemDisabled(item)) tree.move(event.currentTarget, item, false);
        },
    };
}

interface SurfaceOptions {
    anchor: MenuAnchor | null;
    directionFrom?: HTMLElement | null;
    open: boolean;
    submenu?: boolean;
    last?: boolean;
    focus?: boolean;
}

export function useMenuSurface(tree: MenuTree, surfaceRef: RefObject<HTMLElement | null>, {anchor, directionFrom, open, submenu, last, focus = true}: SurfaceOptions): void {
    useLayoutEffect(() => {
        const surface = surfaceRef.current;
        if (!open || !surface) return;
        const remove = tree.register(surface);
        const stopPosition = anchor && watchMenuPosition(surface, anchor, submenu, directionFrom);
        tree.edge(surface, last, focus);
        return () => {
            stopPosition?.();
            remove();
        };
    }, [anchor, directionFrom, focus, last, open, submenu, surfaceRef, tree]);
}

export function useMenuSubmenu(tree: MenuTree, enabled = true) {
    const triggerRef = useRef<HTMLElement | null>(null);
    const surfaceRef = useRef<HTMLElement | null>(null);
    const focusOnMount = useRef(false);
    const [open, setOpen] = useState(false);
    const hide = useCallback(() => setOpen(false), []);
    const show = useCallback((focus: boolean) => {
        const trigger = triggerRef.current;
        if (!trigger) return;
        tree.openBranch(trigger, hide);
        if (surfaceRef.current) {
            if (focus) tree.edge(surfaceRef.current);
        } else {
            focusOnMount.current = focus;
            setOpen(true);
        }
    }, [hide, tree]);
    const close = useCallback(() => {
        const trigger = triggerRef.current;
        const parent = trigger?.closest<HTMLElement>(menuSelector);
        if (!trigger || !parent) return;
        tree.closeBranch(parent);
        tree.move(parent, trigger);
    }, [tree]);
    useLayoutEffect(() => {
        const trigger = triggerRef.current;
        if (trigger && enabled) return tree.registerSubmenu(trigger, () => show(true));
    }, [enabled, show, tree]);
    useMenuSurface(tree, surfaceRef, {anchor: triggerRef.current, open, submenu: true, focus: focusOnMount.current});
    return {triggerRef, surfaceRef, open, show, close};
}
