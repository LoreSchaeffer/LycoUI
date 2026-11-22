import React, {useCallback, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {menuPortalHost} from '../../primitives/Menu/menu-surface';
import {ContextMenu} from './ContextMenu';
import {ContextMenuAnchorContext, ContextMenuContext, type ContextMenuItemDef} from './ContextMenuContext';

export interface ContextMenuProviderProps {
    children: React.ReactNode;
}

interface MenuInvocation {
    trigger: HTMLElement;
    x: number;
    y: number;
    items: ContextMenuItemDef[];
    version: number;
}

export const ContextMenuProvider: React.FC<ContextMenuProviderProps> = ({children}) => {
    const [invocation, setInvocation] = useState<MenuInvocation | null>(null);
    const nextVersion = useRef(0);
    const hideContextMenu = useCallback(() => setInvocation(null), []);
    const showContextMenu = useCallback((event: React.MouseEvent | React.KeyboardEvent, items: ContextMenuItemDef[]) => {
        if (event.defaultPrevented) return;
        if ('key' in event && event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        event.preventDefault();
        event.stopPropagation();
        setInvocation({trigger: event.currentTarget as HTMLElement, x: 'clientX' in event ? event.clientX : 0, y: 'clientY' in event ? event.clientY : 0, items, version: ++nextVersion.current});
    }, []);
    const contextValue = useMemo(() => ({showContextMenu, hideContextMenu}), [showContextMenu, hideContextMenu]);
    return <ContextMenuContext.Provider value={contextValue}>
        {children}
        {invocation && createPortal(<ContextMenuAnchorContext.Provider value={invocation.trigger}>
            <ContextMenu key={invocation.version} items={invocation.items} x={invocation.x} y={invocation.y} onClose={hideContextMenu} isRoot/>
        </ContextMenuAnchorContext.Provider>, menuPortalHost(invocation.trigger))}
    </ContextMenuContext.Provider>;
};
ContextMenuProvider.displayName = 'ContextMenuProvider';
