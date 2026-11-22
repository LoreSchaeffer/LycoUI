import React, {forwardRef, useEffect, useLayoutEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {menuPortalHost} from '../../primitives/Menu/menu-surface';
import {menuSurfaceEvents, useMenuSurface} from '../../primitives/Menu/useMenuSurface';
import {classContract} from '../../styles/class-contract';
import {useDropdownMenuContext, useDropdownMenuNavigation} from './DropdownMenuContext';

export interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
}

export const DropdownMenuContent = forwardRef<HTMLDivElement, DropdownMenuContentProps>(
    ({children, className = '', onKeyDown, onFocus, onPointerOver, ...props}, ref) => {
        const {isOpen, menuId, closeMenu, triggerRef} = useDropdownMenuContext();
        const {tree, surfaceRef, focusLast, rootElement} = useDropdownMenuNavigation(triggerRef);
        const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
        const anchor = triggerRef.current ?? rootElement ?? null;
        const open = isOpen && portalHost !== null;
        useLayoutEffect(() => {
            if (isOpen && rootElement !== null) setPortalHost(menuPortalHost(triggerRef.current ?? rootElement ?? null));
            else setPortalHost(null);
        }, [isOpen, rootElement, triggerRef]);
        useMenuSurface(tree, surfaceRef, {anchor, open, last: focusLast.current});
        useEffect(() => {
            if (open) return tree.dismissOutside(anchor, () => closeMenu(false));
        }, [anchor, closeMenu, open, tree]);
        if (!open || !portalHost) return null;
        const events = menuSurfaceEvents<HTMLDivElement>(tree, () => closeMenu(), () => closeMenu());

        return createPortal(<div
            {...props}
            ref={node => {
                surfaceRef.current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) ref.current = node;
            }}
            className={`${classContract.dropdown.menu} ${className}`}
            id={menuId}
            role="menu"
            tabIndex={-1}
            onKeyDown={event => {
                onKeyDown?.(event);
                events.onKeyDown?.(event);
            }}
            onFocus={event => {
                onFocus?.(event);
                events.onFocus?.(event);
            }}
            onPointerOver={event => {
                onPointerOver?.(event);
                events.onPointerOver?.(event);
            }}
        >{children}</div>, portalHost);
    }
);
DropdownMenuContent.displayName = 'DropdownMenuContent';
