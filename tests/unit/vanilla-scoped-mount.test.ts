import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {destroyLycoUI, initLycoUI} from '../../packages/core/src/vanilla/init';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

const entries = [
    ['accordion', '<div class="accordion-custom"><div class="accordion-item-custom" data-title="Item"><input value="authored"></div></div>'],
    ['alert', '<div class="alert"><button type="button" class="alert-close">Close</button></div>'],
    ['navbar', '<nav class="navbar"><button class="navbar-toggle">Toggle</button><div class="navbar-collapse">Links</div></nav>'],
    ['sidebar', '<aside class="sidebar"><a href="#">Sidebar link</a></aside>'],
    ['pagination', '<nav class="pagination-custom" data-total-pages="3"><span>Author pagination fallback</span></nav>'],
    ['tabs', '<div class="tabs"><div class="tabs-list"><button role="tab" data-lyco-tab-value="one">One</button><button role="tab" data-lyco-tab-value="two">Two</button></div><div role="tabpanel" data-lyco-tab-value="one">First</div><div role="tabpanel" data-lyco-tab-value="two">Second</div></div>'],
    ['range', '<input type="range" class="range-custom" aria-valuenow="77">'],
    ['file-upload', '<label class="fileupload" tabindex="0"><input type="file">Upload</label>'],
    ['code', '<div class="code"><pre><code>hello</code></pre></div>'],
    ['input', '<input type="text" class="input-custom" data-label="Name">'],
    ['textarea', '<textarea class="textarea-custom" data-label="Notes"></textarea>'],
    ['tooltip', '<button data-lyco-tooltip="Tip" aria-describedby="description">Target</button>'],
    ['gallery', '<div class="image-viewer"></div>'],
] as const;

describe('scoped Vanilla mount', () => {
    let host: HTMLElement;

    beforeEach(() => {
        host = document.createElement('section');
        document.body.append(host);
    });

    afterEach(() => {
        for (const iframe of host.querySelectorAll('iframe')) {
            if (iframe.contentDocument) destroyLycoUI(iframe.contentDocument);
        }
        destroyLycoUI(host);
        host.remove();
        vi.useRealTimers();
    });

    it.each(entries)('mounts a matching %s root once, restores it and leaves its sibling untouched', (name, markup) => {
        host.innerHTML = `<section><div>${markup}</div></section><section>${markup}</section>`;
        const first = host.firstElementChild!.firstElementChild!.firstElementChild as HTMLElement;
        const sibling = host.lastElementChild!.firstElementChild as HTMLElement;
        const firstParent = first.parentNode;
        const before = first.outerHTML;
        const siblingBefore = sibling.outerHTML;
        initLycoUI(first);
        const controller = controllerRegistry.get(first, name);
        expect(controller).toBeDefined();
        initLycoUI(first);
        expect(controllerRegistry.get(first, name)).toBe(controller);
        expect(controllerRegistry.get(sibling, name)).toBeUndefined();
        expect(sibling.outerHTML).toBe(siblingBefore);

        destroyLycoUI(first);
        destroyLycoUI(first);
        expect(controllerRegistry.get(first, name)).toBeUndefined();
        expect(first.parentNode).toBe(firstParent);
        expect(first.outerHTML).toBe(before);
        initLycoUI(first);
        expect(controllerRegistry.get(first, name)).toBeDefined();
        expect(controllerRegistry.get(first, name)).not.toBe(controller);
    });

    it('cancels an Alert timer and supports fresh dismissal after remount', () => {
        vi.useFakeTimers();
        host.innerHTML = '<div class="alert" data-duration="0.05">Timed alert</div>';
        const alert = host.firstElementChild as HTMLElement;
        initLycoUI(host);
        expect(alert.querySelector('.alert-progress')).not.toBeNull();
        destroyLycoUI(host);
        expect(alert.querySelector('.alert-progress')).toBeNull();
        vi.advanceTimersByTime(60);
        expect(host.contains(alert)).toBe(true);

        initLycoUI(host);
        vi.advanceTimersByTime(60);
        expect(host.contains(alert)).toBe(false);
        expect(controllerRegistry.get(alert, 'alert')).toBeUndefined();
    });

    it('releases nested controllers and their portals when an Alert dismisses itself', () => {
        host.innerHTML = '<div class="alert"><button class="alert-close">Close</button><button data-lyco-tooltip="Nested description">Info</button></div>';
        const alert = host.firstElementChild as HTMLElement;
        const trigger = alert.querySelector<HTMLButtonElement>('[data-lyco-tooltip]')!;
        initLycoUI(alert);
        try {
            trigger.dispatchEvent(new Event('focus'));
            expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Nested description');

            alert.querySelector<HTMLButtonElement>('.alert-close')?.click();

            expect(alert.isConnected).toBe(false);
            expect(controllerRegistry.get(trigger, 'tooltip')).toBeUndefined();
            expect(document.querySelector('[role="tooltip"]')).toBeNull();
        } finally {
            destroyLycoUI(alert);
        }
    });

    it('uses the iframe realm for a matching root and portals', () => {
        const iframe = document.createElement('iframe');
        host.append(iframe);
        const frame = iframe.contentDocument!;
        frame.body.innerHTML = '<div><input type="range" class="range-custom" value="6" data-tooltip-format="frameOnly"><button data-lyco-tooltip="Frame description">Target</button></div>';
        iframe.contentWindow!.lycoFormatters = {frameOnly: value => `frame:${value}`};
        const root = frame.body.firstElementChild as HTMLElement;
        const range = root.querySelector('input')!;
        const button = root.querySelector('button')!;

        initLycoUI(root);
        expect(root.querySelector('.range-tooltip-value')?.textContent).toBe('frame:6');
        expect(root.querySelector('.range')?.ownerDocument).toBe(frame);
        button.dispatchEvent(new Event('focus'));
        expect(frame.querySelector('[role="tooltip"]')?.textContent).toBe('Frame description');
        expect(document.querySelector('[role="tooltip"]')).toBeNull();

        destroyLycoUI(range);
        expect(controllerRegistry.get(range, 'range')).toBeUndefined();
        expect(range.parentNode).toBe(root);
        destroyLycoUI(root);
        expect(frame.querySelector('[role="tooltip"]')).toBeNull();
    });

    it('does not shut down the controllers of an adjacent mounted subtree', () => {
        host.innerHTML = '<section id="outer"><section id="inner"><input type="range" class="range-custom"></section></section><section id="sibling"><input type="range" class="range-custom"></section>';
        const outer = host.querySelector('#outer')!;
        const inner = host.querySelector('#inner')!;
        const sibling = host.querySelector('#sibling')!;
        initLycoUI(outer);
        expect(inner.querySelectorAll('.range')).toHaveLength(1);
        expect(sibling.querySelectorAll('.range')).toHaveLength(0);
        initLycoUI(sibling);
        const outerRange = inner.querySelector('input')!;
        const siblingRange = sibling.querySelector('input')!;
        const siblingController = controllerRegistry.get(siblingRange, 'range');
        initLycoUI(inner);
        expect(inner.querySelectorAll('.range')).toHaveLength(1);
        destroyLycoUI(inner);
        expect(controllerRegistry.get(outerRange, 'range')).toBeUndefined();
        expect(controllerRegistry.get(siblingRange, 'range')).toBe(siblingController);
        expect(sibling.querySelectorAll('.range')).toHaveLength(1);
    });
});
