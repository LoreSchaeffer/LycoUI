import React, {useContext, useEffect, useMemo, useRef, useState} from 'react';
import {focusMenuTrigger, MenuTree} from '../../primitives/Menu/menu-surface';
import {menuSurfaceEvents, useMenuSurface} from '../../primitives/Menu/useMenuSurface';
import {ContextMenuAnchorContext, type ContextMenuItemDef, ContextMenuNavigationContext} from './ContextMenuContext';
import {ContextMenuItem} from './ContextMenuItem';
import './ContextMenu.scss';

export interface ContextMenuProps extends React.HTMLAttributes<HTMLUListElement> {
    items: ContextMenuItemDef[];
    x: number | string;
    y: number | string;
    onClose: () => void;
    isRoot?: boolean;
}

export const ContextMenu = React.forwardRef<HTMLUListElement, ContextMenuProps>(
    ({items, x, y, onClose, isRoot = false, className = '', style, onKeyDown, onFocus, onPointerOver, onContextMenu, ...props}, ref) => {
        const surfaceRef = useRef<HTMLUListElement>(null);
        const trigger = useContext(ContextMenuAnchorContext);
        const initialFocus = useRef<HTMLElement | null>(null);
        const [tree] = useState(() => new MenuTree());
        const point = useMemo(() => typeof x === 'number' && typeof y === 'number' ? {left: x, top: y, width: 0, height: 0} : null, [x, y]);
        const anchor = isRoot ? (x || y ? point : trigger ?? point) : null;
        const close = () => {
            onClose();
            const target = trigger ?? initialFocus.current;
            if (target) focusMenuTrigger(target);
        };
        const events = menuSurfaceEvents<HTMLUListElement>(tree, close, close);
        useMenuSurface(tree, surfaceRef, {anchor, directionFrom: trigger, open: true});
        useEffect(() => tree.dismissOutside(trigger, onClose), [onClose, tree, trigger]);

        return <ContextMenuNavigationContext.Provider value={tree}>
            <ul
                {...props}
                ref={node => {
                    if (node && !surfaceRef.current && !initialFocus.current) initialFocus.current = node.ownerDocument.activeElement as HTMLElement;
                    surfaceRef.current = node;
                    if (typeof ref === 'function') ref(node);
                    else if (ref) ref.current = node;
                }}
                className={`context-menu ${className}`}
                role="menu"
                tabIndex={-1}
                style={{top: y, left: x, position: isRoot ? 'fixed' : 'absolute', ...style}}
                onContextMenu={event => {
                    event.preventDefault();
                    event.stopPropagation();
                    onContextMenu?.(event);
                }}
                onKeyDown={event => { onKeyDown?.(event); events.onKeyDown?.(event); }}
                onFocus={event => { onFocus?.(event); events.onFocus?.(event); }}
                onPointerOver={event => { onPointerOver?.(event); events.onPointerOver?.(event); }}
            >
                {items.map((item, index) => <ContextMenuItem key={item.id || index} item={item} onClose={close}/>)}
            </ul>
        </ContextMenuNavigationContext.Provider>;
    });
ContextMenu.displayName = 'ContextMenu';
