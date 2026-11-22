import React, {useContext, useId, useState} from 'react';
import {createPortal} from 'react-dom';
import clsx from 'clsx';
import {menuPortalHost, MenuTree} from '../../primitives/Menu/menu-surface';
import {menuSurfaceEvents, useMenuSubmenu} from '../../primitives/Menu/useMenuSurface';
import {type ContextMenuItemDef, ContextMenuNavigationContext} from './ContextMenuContext';

export interface ContextMenuItemProps extends React.HTMLAttributes<HTMLLIElement> {
    item: ContextMenuItemDef;
    onClose: () => void;
}

export const ContextMenuItem = React.forwardRef<HTMLLIElement, ContextMenuItemProps>(
    ({item, onClose, className, onClick, onPointerEnter, ...props}, ref) => {
        const contextTree = useContext(ContextMenuNavigationContext);
        const [localTree] = useState(() => new MenuTree());
        const tree = contextTree ?? localTree;
        const hasSubmenu = !!item.submenu?.length;
        const {triggerRef, surfaceRef, open, show, close} = useMenuSubmenu(tree, hasSubmenu && !item.disabled);
        const id = `lyco-context-submenu-${useId()}`;

        if (item.type === 'separator') return <li {...props} ref={ref} className={clsx('context-menu-separator', className)} role="separator"/>;

        return <li
            {...props}
            ref={node => {
                triggerRef.current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) ref.current = node;
            }}
            className={clsx('context-menu-item', item.danger && 'context-menu-item-danger', item.disabled && 'is-disabled',
                open && 'is-hovered', hasSubmenu && 'context-menu-item-has-submenu', className)}
            role="menuitem"
            tabIndex={-1}
            aria-disabled={item.disabled}
            aria-haspopup={hasSubmenu ? 'menu' : undefined}
            aria-expanded={hasSubmenu ? open : undefined}
            aria-controls={open ? id : undefined}
            onPointerEnter={event => {
                onPointerEnter?.(event);
                if (!event.defaultPrevented && hasSubmenu && !item.disabled && event.pointerType === 'mouse') show(false);
            }}
            onClick={event => {
                event.stopPropagation();
                if (item.disabled) return;
                onClick?.(event);
                if (event.defaultPrevented) return;
                if (hasSubmenu) show(true);
                else {
                    item.onClick?.(event);
                    if (!event.defaultPrevented) onClose();
                }
            }}
        >
            {item.icon && <span className="context-menu-icon" aria-hidden="true">{item.icon}</span>}
            <span className="context-menu-label">{item.label}</span>
            {hasSubmenu && <span className="context-menu-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                </svg>
            </span>}
            {hasSubmenu && open && createPortal(<ul
                className="context-menu"
                id={id}
                role="menu"
                ref={node => { surfaceRef.current = node; }}
                tabIndex={-1}
                {...menuSurfaceEvents<HTMLUListElement>(tree, close, onClose, true)}
            >
                {item.submenu!.map((child, index) => <ContextMenuItem key={child.id || index} item={child} onClose={onClose}/>)}
            </ul>, menuPortalHost(triggerRef.current))}
        </li>;
    });
ContextMenuItem.displayName = 'ContextMenuItem';
