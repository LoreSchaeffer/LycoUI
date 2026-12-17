import React from 'react';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {initLycoAlerts} from '../../packages/core/src/components/Alert/Alert.vanilla';
import {initLycoAccordions} from '../../packages/core/src/components/Accordion/Accordion.vanilla';
import {initTabs} from '../../packages/core/src/components/Tabs/Tabs.vanilla';
import {Tabs, TabsList, TabTrigger, TabContent} from '../../packages/core/src/components/Tabs/Tabs';
import {TooltipController} from '../../packages/core/src/components/Tooltip/Tooltip.vanilla';
import {createDismissableLayer} from '../../packages/core/src/interaction/dismissable-layer';
import {computeFloatingPosition} from '../../packages/core/src/interaction/floating-position';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';
import {notification} from '../../packages/core/src/components/Notification/Notification.vanilla';
import {snackbar} from '../../packages/core/src/components/Snackbar/Snackbar.vanilla';

afterEach(() => {
    notification.destroy();
    snackbar.destroy();
    controllerRegistry.destroy(document.body);
    document.body.replaceChildren();
    vi.useRealTimers();
});

describe('Vanilla overlay contracts', () => {
    it('normalizes authored tab selection, reciprocal names, and keyboard ownership', () => {
        document.body.innerHTML = `<div class="tabs">
            <div class="tabs-list" role="tablist">
                <button role="tab" data-lyco-tab-value="first" aria-controls="wrong">First</button>
                <button role="tab" data-lyco-tab-value="second" aria-selected="true">Second</button>
            </div>
            <section role="tabpanel" data-lyco-tab-value="first" id="first-panel"></section>
            <section role="tabpanel" data-lyco-tab-value="second" id="second-panel" aria-labelledby="wrong"></section>
        </div>`;
        initTabs();
        const [first, second] = document.querySelectorAll('button');
        expect(first.tabIndex).toBe(-1);
        expect(second.tabIndex).toBe(0);
        expect(first.getAttribute('aria-controls')).toBe('first-panel');
        expect(document.getElementById('second-panel')?.getAttribute('aria-labelledby')).toBe(second.id);
        second.focus();
        second.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
        expect(document.activeElement).toBe(first);
        expect(first.getAttribute('aria-selected')).toBe('true');
    });

    it('excludes closed accordion content, focuses the header on close, and restores authored nodes', () => {
        document.body.innerHTML = '<div class="accordion-custom"><div class="accordion-item-custom" data-title="Group"><input tabindex="3"></div></div>';
        const root = document.querySelector<HTMLElement>('.accordion-custom')!;
        const input = root.querySelector('input')!;
        const onChange = vi.fn();
        root.addEventListener('lyco:accordion-change', onChange);
        initLycoAccordions();
        const button = root.querySelector('button')!;
        const panel = root.querySelector<HTMLElement>('.accordion-collapse')!;
        expect(panel.hidden).toBe(true);
        button.click();
        expect(panel.hidden).toBe(false);
        input.focus();
        button.click();
        expect(panel.hasAttribute('inert')).toBe(true);
        expect(document.activeElement).toBe(button);
        expect(onChange).toHaveBeenCalledTimes(2);
        controllerRegistry.destroy(root);
        expect(root.querySelector('input')).toBe(input);
        expect(input.tabIndex).toBe(3);
    });

    it('reports alert dismissal and timeout once, without firing when destroyed', () => {
        vi.useFakeTimers();
        const events: string[] = [];
        document.body.addEventListener('lyco:alert-close', (event) => events.push((event as CustomEvent).detail.reason), {signal: AbortSignal.timeout(10000)});
        document.body.innerHTML = '<div class="alert" data-duration="1"><button class="alert-close">Dismiss</button></div><div class="alert" data-duration="0.1"></div><div class="alert" data-duration="1" id="destroyed"></div>';
        initLycoAlerts();
        document.querySelector('button')!.click();
        controllerRegistry.destroy(document.getElementById('destroyed')!);
        vi.advanceTimersByTime(1000);
        expect(events).toEqual(['dismiss', 'timeout']);
    });

    it('removes only the tooltip description and hides the tooltip on Escape', () => {
        document.body.innerHTML = '<button aria-describedby="before" data-lyco-tooltip="Details">Trigger</button>';
        const button = document.querySelector('button')!;
        const controller = new TooltipController(button);
        try {
            button.focus();
            const tooltip = document.querySelector('[role="tooltip"]')!;
            button.setAttribute('aria-describedby', `before ${tooltip.id} added`);
            button.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
            expect(document.querySelector('[role="tooltip"]')).toBeNull();
            expect(button.getAttribute('aria-describedby')).toBe('before added');
            expect(document.activeElement).toBe(button);
        } finally {
            controller.destroy();
        }
    });

    it('evicts old notifications, exposes close by ID and pauses timeouts while focused', () => {
        vi.useFakeTimers();
        const notificationIds = Array.from({length: 6}, (_, index) =>
            notification.show({message: `Notice ${index}`, duration: 1}));
        expect(document.getElementById(notificationIds[0])).toBeNull();
        expect(document.querySelectorAll('.notification')).toHaveLength(5);
        notification.close(notificationIds[1]);
        vi.advanceTimersByTime(500);
        expect(document.getElementById(notificationIds[1])).toBeNull();

        const id = snackbar.show({message: 'Name', closable: true, duration: 1});
        const close = document.getElementById(id)!.querySelector('button')!;
        close.focus();
        vi.advanceTimersByTime(1200);
        expect(document.getElementById(id)?.classList.contains('is-exiting')).toBe(false);
        close.blur();
        vi.advanceTimersByTime(1400);
        expect(document.getElementById(id)).toBeNull();

        const idToClose = snackbar.show({message: 'Name', duration: 1});
        (snackbar as typeof snackbar & {close(id: string): void}).close(idToClose);
        vi.advanceTimersByTime(400);
        expect(document.getElementById(idToClose)).toBeNull();
    });
});

describe('shared overlay infrastructure', () => {
    it('dismisses only the top layer in its own document and uses the pointer event there', () => {
        const frame = document.createElement('iframe');
        document.body.append(frame);
        const owner = frame.contentDocument!;
        const bottom = vi.fn();
        const top = vi.fn();
        const releaseBottom = createDismissableLayer({owner, contains: () => false, onDismiss: bottom});
        const releaseTop = createDismissableLayer({owner, contains: () => false, onDismiss: top});
        try {
            document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
            expect(top).not.toHaveBeenCalled();
            owner.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', cancelable: true}));
            expect(top).toHaveBeenCalledTimes(1);
            expect(bottom).not.toHaveBeenCalled();
            const pointerEvent = 'PointerEvent' in owner.defaultView! ? 'pointerdown' : 'mousedown';
            owner.body.dispatchEvent(new MouseEvent(pointerEvent, {bubbles: true}));
            expect(top).toHaveBeenCalledTimes(2);
            expect(bottom).not.toHaveBeenCalled();
        } finally {
            releaseTop();
            releaseBottom();
        }
    });

    it('flips sideways floating surfaces and clamps to VisualViewport offsets', () => {
        const result = computeFloatingPosition({anchor: {left: 95, top: 58, width: 20, height: 24},
            surface: {left: 0, top: 0, width: 80, height: 50}, viewport: {left: 40, top: 50, width: 180, height: 70},
            placement: 'left', gap: 8, gutter: 8, direction: 'ltr'});
        expect(result.placement).toBe('right');
        expect(result.left).toBe(123);
        expect(result.top).toBeGreaterThanOrEqual(58);
        expect(result.top + 50).toBeLessThanOrEqual(112);
    });
});

it('keeps a single tab stop in React tabs and skips disabled tabs', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<Tabs>
            <TabsList><TabTrigger value="one">First</TabTrigger><TabTrigger value="two" disabled>Second</TabTrigger><TabTrigger value="three">Third</TabTrigger></TabsList>
            <TabContent value="one">First panel</TabContent><TabContent value="three">Third panel</TabContent>
        </Tabs>));
        const [first, second, third] = host.querySelectorAll('button');
        expect(first.tabIndex).toBe(0);
        expect(second.tabIndex).toBe(-1);
        expect(third.tabIndex).toBe(-1);
        first.focus();
        await act(async () => first.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true})));
        expect(document.activeElement).toBe(third);
        expect(third.getAttribute('aria-selected')).toBe('true');
        expect(first.tabIndex).toBe(-1);
    } finally {
        await act(async () => root.unmount());
    }
});
