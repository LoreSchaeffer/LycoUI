import React, {forwardRef, useId} from 'react';
import {createPortal} from 'react-dom';
import {menuPortalHost} from '../../primitives/Menu/menu-surface';
import {menuSurfaceEvents, useMenuSubmenu} from '../../primitives/Menu/useMenuSurface';
import {useDropdownMenuContext, useDropdownMenuNavigation} from './DropdownMenuContext';

export interface DropdownMenuSubMenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
    /** The content of the submenu trigger. */
    title: React.ReactNode;
}

export const DropdownMenuSubMenu = forwardRef<HTMLDivElement, DropdownMenuSubMenuProps>(
    ({className = '', title, children, ...props}, ref) => {
        const {triggerRef: rootTrigger, closeMenu} = useDropdownMenuContext();
        const {tree} = useDropdownMenuNavigation(rootTrigger);
        const {triggerRef, surfaceRef, open, show, close} = useMenuSubmenu(tree);
        const id = `lyco-submenu-${useId()}`;
        return <div {...props} ref={ref} className={`dropdown-submenu ${className}`}>
            <button
                ref={node => { triggerRef.current = node; }}
                type="button"
                className="dropdown-submenu-trigger"
                role="menuitem"
                tabIndex={-1}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                onClick={() => show(true)}
                onPointerEnter={event => { if (event.pointerType === 'mouse') show(false); }}
            >
                <span>{title}</span>
                <svg aria-hidden="true" className="dropdown-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                </svg>
            </button>
            {open && createPortal(<div
                className="dropdown-submenu-content is-open"
                id={id}
                ref={node => { surfaceRef.current = node; }}
                role="menu"
                tabIndex={-1}
                {...menuSurfaceEvents<HTMLDivElement>(tree, close, () => closeMenu(), true)}
            >{children}</div>, menuPortalHost(triggerRef.current))}
        </div>;
    }
);
DropdownMenuSubMenu.displayName = 'DropdownMenuSubMenu';
