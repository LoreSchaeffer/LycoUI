import React, {act, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Sidebar} from '../../packages/core/src/components/Sidebar';
import {initLycoSidebars} from '../../packages/core/src/components/Sidebar/Sidebar.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

function ReactOverlay() {
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" aria-controls="react-drawer" onClick={() => setOpen(true)}>Open drawer</button>
        <Sidebar id="react-drawer" variant="overlay" aria-label="Navigation" isOpen={open} onClose={() => setOpen(false)}>
            <button type="button">First</button><button type="button">Last</button>
        </Sidebar>
    </>;
}

describe('Sidebar interaction', () => {
    let host: HTMLDivElement;
    let reactRoot: Root | undefined;

    beforeEach(() => {
        (globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
        host = document.body.appendChild(document.createElement('div'));
    });

    afterEach(async () => {
        if (reactRoot) await act(async () => reactRoot?.unmount());
        reactRoot = undefined;
        controllerRegistry.destroy(host);
        host.remove();
    });

    async function render(element: React.ReactElement): Promise<void> {
        reactRoot ??= createRoot(host);
        await act(async () => reactRoot?.render(element));
    }

    function key(element: Element, value: string, options?: KeyboardEventInit): void {
        element.dispatchEvent(new KeyboardEvent('keydown', {key: value, bubbles: true, cancelable: true, ...options}));
    }

    it('opens and dismisses a declarative Vanilla overlay, synchronizing focus, backdrop and scroll lock', async () => {
        host.innerHTML = `
            <button type="button" data-lyco-toggle="sidebar" data-lyco-target="#drawer">Open drawer</button>
            <aside class="sidebar sidebar-overlay" id="drawer" aria-label="Navigation">
                <button type="button" data-lyco-dismiss="sidebar">Close drawer</button>
                <a href="#docs">Docs</a>
            </aside>`;
        initLycoSidebars();
        const toggle = host.querySelector<HTMLButtonElement>('[data-lyco-toggle]')!;
        const panel = host.querySelector('aside')!;
        expect(panel.hasAttribute('inert')).toBe(true);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        toggle.click();
        await Promise.resolve();

        const dismiss = panel.querySelector('button')!;
        expect(panel.hasAttribute('inert')).toBe(false);
        expect(panel.classList.contains('is-open')).toBe(true);
        expect(host.querySelector('.sidebar-backdrop')?.classList.contains('is-open')).toBe(true);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(document.body.style.overflow).toBe('hidden');
        expect(document.activeElement).toBe(dismiss);
        dismiss.click();
        await Promise.resolve();
        expect(panel.hasAttribute('inert')).toBe(true);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(toggle);
        expect(document.body.style.overflow).toBe('');

        toggle.click();
        (host.querySelector<HTMLElement>('.sidebar-backdrop'))!.click();
        expect(panel.hasAttribute('inert')).toBe(true);
        controllerRegistry.destroy(host);
        expect(host.querySelector('.sidebar-backdrop')).toBeNull();
        expect(toggle.hasAttribute('aria-expanded')).toBe(false);
        toggle.click();
        expect(panel.classList.contains('is-open')).toBe(false);
    });

    it('keeps a closed React overlay inert and restores the correct trigger on Escape', async () => {
        await render(<ReactOverlay/>);
        const toggle = host.querySelector<HTMLButtonElement>('[aria-controls="react-drawer"]')!;
        const panel = host.querySelector('aside')!;
        expect(panel.hasAttribute('inert')).toBe(true);
        await act(async () => toggle.click());
        const [first, last] = panel.querySelectorAll('button');
        expect(panel.getAttribute('aria-modal')).toBe('true');
        expect(document.activeElement).toBe(first);
        first.focus();
        key(first, 'Tab', {shiftKey: true});
        expect(document.activeElement).toBe(last);
        await act(async () => key(last, 'Escape'));
        expect(panel.hasAttribute('inert')).toBe(true);
        expect(document.activeElement).toBe(toggle);
    });

    it.each(['React', 'Vanilla'])('toggles the %s mini flyout with its button and restores focus on Escape', async (surface) => {
        if (surface === 'React') {
            await render(<Sidebar isMini><Sidebar.Dropdown title="Customers">
                <Sidebar.DropdownItem href="#active">Active users</Sidebar.DropdownItem>
            </Sidebar.Dropdown></Sidebar>);
        } else {
            host.innerHTML = `<aside class="sidebar is-mini"><ul><li class="sidebar-dropdown">
                <button type="button" class="sidebar-dropdown-trigger">Customers</button>
                <div class="sidebar-dropdown-menu-wrapper"><a href="#active">Active users</a></div>
            </li></ul></aside>`;
            initLycoSidebars();
        }
        const toggle = host.querySelector<HTMLButtonElement>('.sidebar-dropdown-trigger')!;
        const menu = host.querySelector<HTMLElement>('.sidebar-dropdown-menu-wrapper')!;
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(menu.hasAttribute('inert')).toBe(true);
        await act(async () => toggle.click());
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(menu.hasAttribute('inert')).toBe(false);
        menu.querySelector('a')!.focus();
        await act(async () => key(menu.querySelector('a')!, 'Escape'));
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(menu.hasAttribute('inert')).toBe(true);
        expect(document.activeElement).toBe(toggle);
    });

    it('supports pointer capture, pointer cancellation and keyboard resizing in Vanilla', () => {
        host.innerHTML = `<aside class="sidebar" data-default-width="250" data-min-width="200" data-max-width="300">
            <div class="sidebar-resizer"></div>
        </aside>`;
        initLycoSidebars();
        const sidebar = host.querySelector('aside')!;
        const handle = sidebar.querySelector<HTMLElement>('.sidebar-resizer')!;
        const capture = vi.fn();
        Object.defineProperty(handle, 'setPointerCapture', {value: capture});
        function pointer(type: string, clientX: number): void {
            handle.dispatchEvent(new PointerEvent(type, {pointerId: 7, pointerType: 'touch', clientX, bubbles: true}));
        }

        expect(handle.getAttribute('aria-valuenow')).toBe('250');
        key(handle, 'ArrowRight');
        expect(handle.getAttribute('aria-valuenow')).toBe('260');
        expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('260px');
        pointer('pointerdown', 100);
        pointer('pointermove', 125);
        expect(capture).toHaveBeenCalledWith(7);
        expect(handle.getAttribute('aria-valuenow')).toBe('285');
        expect(sidebar.classList.contains('sidebar-resizing')).toBe(true);
        pointer('pointercancel', 125);
        pointer('pointermove', 145);
        expect(handle.getAttribute('aria-valuenow')).toBe('285');
        expect(sidebar.classList.contains('sidebar-resizing')).toBe(false);
    });
});
