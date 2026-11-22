// @vitest-environment jsdom
import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DropdownMenu, DropdownMenuContent, DropdownMenuContext, type DropdownMenuContextValue, DropdownMenuItem, DropdownMenuSubMenu, DropdownMenuTrigger} from '../../packages/core/src/components/DropdownMenu';
import {ContextMenuProvider, useContextMenu} from '../../packages/core/src/components/ContextMenu';
import {initLycoContextMenus} from '../../packages/core/src/components/ContextMenu/ContextMenu.vanilla';
import {initLycoDropdownMenus} from '../../packages/core/src/components/DropdownMenu/DropdownMenu.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

const byText = (text: string) => Array.from(document.querySelectorAll<HTMLElement>('button, [role="menuitem"]'))
    .find(element => element.textContent?.trim() === text)!;
const key = (element: HTMLElement, name: string, options?: KeyboardEventInit) =>
    element.dispatchEvent(new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true, ...options}));

function ContextTrigger({select}: {select: () => void}) {
    const {showContextMenu} = useContextMenu();
    return <button type="button" onContextMenu={event => showContextMenu(event, [
        {id: 'disabled', label: 'Disabled', disabled: true},
        {id: 'more', label: 'More', submenu: [{id: 'share', label: 'Share', onClick: select}]},
    ])}>Open context</button>;
}

function CustomDropdown() {
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const [isOpen, setIsOpen] = React.useState(true);
    const value: DropdownMenuContextValue = {
        triggerRef, isOpen, setIsOpen, menuId: 'consumer-menu',
        closeMenu: (restoreFocus = true) => {
            setIsOpen(false);
            if (restoreFocus) triggerRef.current?.focus();
        },
    };
    return <DropdownMenuContext.Provider value={value}>
        <DropdownMenuTrigger>Custom trigger</DropdownMenuTrigger>
        <DropdownMenuContent><DropdownMenuItem>Custom action</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenuContext.Provider>;
}

describe('menu keyboard behavior', () => {
    let host: HTMLDivElement;
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        host = document.createElement('div');
        document.body.append(host);
    });
    afterEach(() => {
        controllerRegistry.destroy(host);
        host.remove();
    });

    it('opens a React dropdown from ArrowUp, traverses a submenu, and returns focus', async () => {
        const select = vi.fn();
        const root = createRoot(host);
        try {
            await act(async () => root.render(<DropdownMenu>
                <DropdownMenuTrigger>Open dropdown</DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>First</DropdownMenuItem>
                    <DropdownMenuItem disabled>Disabled</DropdownMenuItem>
                    <DropdownMenuSubMenu title="More"><DropdownMenuItem onClick={select}>Share</DropdownMenuItem></DropdownMenuSubMenu>
                </DropdownMenuContent>
            </DropdownMenu>));
            const trigger = byText('Open dropdown');
            trigger.focus();
            await act(async () => key(trigger, 'ArrowUp'));
            expect(document.activeElement).toBe(byText('More'));
            expect(byText('First').tabIndex).toBe(-1);
            await act(async () => key(byText('More'), 'ArrowRight'));
            expect(document.activeElement).toBe(byText('Share'));
            await act(async () => key(byText('Share'), 'Escape'));
            expect(document.activeElement).toBe(byText('More'));
            await act(async () => key(byText('More'), 'ArrowRight'));
            await act(async () => key(byText('Share'), 'Enter'));
            expect(select).toHaveBeenCalledOnce();
            expect(document.activeElement).toBe(trigger);
        } finally {
            await act(async () => root.unmount());
        }
    });

    it('opens a React context menu at the trigger and restores focus on Escape', async () => {
        const root = createRoot(host);
        try {
            await act(async () => root.render(<ContextMenuProvider><ContextTrigger select={vi.fn()}/></ContextMenuProvider>));
            const trigger = byText('Open context');
            trigger.focus();
            await act(async () => trigger.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true})));
            expect(document.activeElement).toBe(byText('More'));
            await act(async () => key(byText('More'), 'Escape'));
            expect(document.activeElement).toBe(trigger);
        } finally {
            await act(async () => root.unmount());
        }
    });

    it('supports a consumer-provided DropdownMenuContext with the original public fields', async () => {
        const root = createRoot(host);
        try {
            await act(async () => root.render(<CustomDropdown/>));
            expect(document.activeElement).toBe(byText('Custom action'));
            await act(async () => key(byText('Custom action'), 'Escape'));
            expect(document.activeElement).toBe(byText('Custom trigger'));
        } finally {
            await act(async () => root.unmount());
        }
    });

    it.each(['context-menu', 'dropdown'] as const)('enhances a Vanilla %s template, runs the chosen command and tears down', (type) => {
        const select = vi.fn();
        host.innerHTML = `<button type="button" data-lyco-toggle="${type}" data-lyco-target="#menu">Open</button>
            <template id="menu"><div role="menu">
                <button type="button" role="menuitem" disabled>Disabled</button>
                <button type="button" role="menuitem" data-lyco-submenu="#submenu">More</button>
                <template id="submenu"><div role="menu"><button type="button" role="menuitem" data-lyco-command="share">Share</button></div></template>
            </div></template>`;
        host.addEventListener('lyco:menu-select', select);
        initLycoContextMenus(host);
        initLycoDropdownMenus(host);
        const trigger = byText('Open');
        trigger.focus();
        key(trigger, type === 'dropdown' ? 'ArrowDown' : 'F10', {shiftKey: type === 'context-menu'});
        expect(document.activeElement).toBe(byText('More'));
        key(byText('More'), 'ArrowRight');
        expect(document.activeElement).toBe(byText('Share'));
        key(byText('Share'), 'Enter');
        expect(select).toHaveBeenCalledOnce();
        expect(select.mock.calls[0][0].detail.command).toBe('share');
        expect(document.activeElement).toBe(trigger);
        controllerRegistry.destroy(host);
        expect(document.querySelector('[role="menu"]')).toBeNull();
        expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    });
});
