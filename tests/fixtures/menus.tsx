import React from 'react';
import {createRoot} from 'react-dom/client';
import {ContextMenuProvider, useContextMenu} from '../../packages/core/src/components/ContextMenu';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSubMenu, DropdownMenuTrigger} from '../../packages/core/src/components/DropdownMenu';

function ContextTrigger() {
    const {showContextMenu} = useContextMenu();
    const open = (event: React.MouseEvent | React.KeyboardEvent) => showContextMenu(event, [
        {id: 'one', label: 'First'},
        {id: 'disabled', label: 'Disabled', disabled: true},
        {id: 'more', label: 'More', submenu: [{id: 'action', label: 'Nested action'}]},
        ...Array.from({length: 20}, (_, index) => ({id: `item-${index}`, label: `Action ${index + 1}`})),
    ]);
    return <button type="button" aria-haspopup="menu" onContextMenu={open} onKeyDown={open}>Menu trigger</button>;
}

export function mountMenu(type: 'context-menu' | 'dropdown') {
    const host = document.querySelector<HTMLElement>('#react-menu-host')!;
    createRoot(host).render(<>
        {type === 'context-menu' ? <ContextMenuProvider><ContextTrigger/></ContextMenuProvider> : <DropdownMenu>
            <DropdownMenuTrigger>Menu trigger</DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuItem>First</DropdownMenuItem>
                <DropdownMenuItem disabled>Disabled</DropdownMenuItem>
                <DropdownMenuSubMenu title="More"><DropdownMenuItem>Nested action</DropdownMenuItem></DropdownMenuSubMenu>
                {Array.from({length: 20}, (_, index) => <DropdownMenuItem key={index}>Action {index + 1}</DropdownMenuItem>)}
            </DropdownMenuContent>
        </DropdownMenu>}
        <button type="button">After trigger</button>
    </>);
}
