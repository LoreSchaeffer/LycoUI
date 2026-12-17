import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {Avatar} from '../../packages/core/src/components/Avatar/Avatar';
import {CodeEditor} from '../../packages/core/src/components/Code/CodeEditor';
import {initLycoCarousels} from '../../packages/core/src/components/Carousel/Carousel.vanilla';
import {LycoImageViewerController} from '../../packages/core/src/components/ImageViewer/ImageViewer.vanilla';
import {LycoPaginationController} from '../../packages/core/src/components/Pagination/Pagination.vanilla';
import {ProgressBar} from '../../packages/core/src/components/ProgressBar/ProgressBar';
import {Step} from '../../packages/core/src/components/Stepper/Step';
import {Stepper} from '../../packages/core/src/components/Stepper/Stepper';
import {Video} from '../../packages/core/src/components/Video/Video';
import StandardVideo, {vanillaHtml as standardVideoHtml} from '../../packages/docs/src/pages/components/Video/examples/StandardVideo';
import VerticalVideo, {vanillaHtml as verticalVideoHtml} from '../../packages/docs/src/pages/components/Video/examples/VerticalVideo';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
afterEach(() => document.body.replaceChildren());

it('recovers an Avatar with a new URL and gives its fallback the image name', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(() => root.render(<Avatar src="/missing.png" alt="Ada Lovelace" fallback="AL"/>));
        await act(() => host.querySelector('img')!.dispatchEvent(new Event('error')));
        expect(host.querySelector('.avatar-fallback')?.getAttribute('aria-label')).toBe('Ada Lovelace');
        await act(() => root.render(<Avatar src="/new.png" alt="Ada Lovelace" fallback="AL"/>));
        expect(host.querySelector('img')?.getAttribute('src')).toBe('/new.png');
    } finally {
        await act(() => root.unmount());
    }
});

it('synchronizes both scroll axes when React replaces the highlighted pre', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const render = (html: string) => root.render(<CodeEditor html={html} code="text" editable status="success" onChange={() => {}}/>);
    try {
        await act(() => render('<pre data-highlight="old"><code>text</code></pre>'));
        const textarea = host.querySelector('textarea')!;
        textarea.scrollTop = 54;
        textarea.scrollLeft = 208;
        await act(() => render('<pre data-highlight="next"><code>text</code></pre>'));
        const pre = host.querySelector('pre')!;
        expect(pre.dataset.highlight).toBe('next');
        expect([pre.scrollTop, pre.scrollLeft]).toEqual([54, 208]);
    } finally {
        await act(() => root.unmount());
    }
});

it('keeps Vanilla compact pagination controls in place and restores its keyboard trigger', () => {
    document.body.innerHTML = '<nav data-variant="compact" data-current-page="2" data-total-pages="4"></nav>';
    const nav = document.querySelector('nav')!;
    const controller = new LycoPaginationController(nav);
    const changed = vi.fn();
    nav.addEventListener('pageChange', changed);
    const next = nav.querySelector<HTMLButtonElement>('.pagination-btn-next')!;
    const openEditor = () => {
        nav.querySelector<HTMLButtonElement>('.pagination-current-page')!.click();
        return nav.querySelector<HTMLInputElement>('input')!;
    };
    try {
        const editor = openEditor();
        editor.value = '';
        next.focus();
        expect(nav.querySelector('input')).toBeNull();
        expect(document.activeElement).toBe(next);
        expect(nav.querySelector('.pagination-btn-next')).toBe(next);
        expect(changed).not.toHaveBeenCalled();
        const secondEditor = openEditor();
        secondEditor.value = '3';
        secondEditor.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
        expect(nav.dataset.currentPage).toBe('3');
        expect(document.activeElement).toBe(nav.querySelector('.pagination-current-page'));
        expect(changed).toHaveBeenCalledTimes(1);
    } finally {
        controller.destroy();
    }
});

it('normalizes the React ProgressBar range before emitting style and ARIA', () => {
    document.body.innerHTML = renderToStaticMarkup(<><ProgressBar value={160} max={0}/><ProgressBar value={Number.NaN} max={12}/></>);
    const [first, second] = document.querySelectorAll('[role="progressbar"]');
    expect(first?.getAttribute('aria-valuemax')).toBe('100');
    expect(first?.getAttribute('aria-valuenow')).toBe('100');
    expect(first?.querySelector('.progress-bar')?.getAttribute('style')).toContain('scaleX(1)');
    expect(second?.getAttribute('aria-valuenow')).toBe('0');
    expect(second?.querySelector('.progress-bar')?.getAttribute('style')).toContain('scaleX(0)');
});

it('exposes a completed React Step to assistive technology', () => {
    document.body.innerHTML = renderToStaticMarkup(<Stepper activeStep={1}><Step title="Cart"/><Step title="Checkout"/></Stepper>);
    const complete = document.querySelector('.step.is-completed');
    expect(complete?.querySelector('.visually-hidden')?.textContent?.trim()).toBe('Completed:');
    expect(complete?.hasAttribute('aria-current')).toBe(false);
    expect(document.querySelector('[aria-current="step"]')?.textContent).toContain('Checkout');
});

it('labels new Carousel slides, ignores input arrows, and publishes a confirmed scroll change once', () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<section data-lyco-carousel><div data-lyco-carousel-track>
        <div data-lyco-carousel-slide><input aria-label="Slide input"></div>
        <div data-lyco-carousel-slide>Two</div>
    </div></section>`;
    const root = document.querySelector('section')!;
    const track = root.firstElementChild as HTMLElement;
    const [first, second] = Array.from(track.children) as HTMLElement[];
    const changes: number[] = [];
    root.addEventListener('lyco:carousel-change', event => changes.push((event as CustomEvent).detail.index));
    for (const [item, offset] of [[first, 0], [second, 120]] as const) {
        Object.defineProperty(item, 'offsetLeft', {value: offset});
        Object.defineProperty(item, 'clientWidth', {value: 100});
    }
    Object.defineProperty(track, 'clientWidth', {value: 100});
    track.scrollTo = vi.fn();
    try {
        initLycoCarousels(root);
        root.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}));
        expect(changes).toEqual([]);
        expect(root.classList.contains('carousel')).toBe(true);
        expect(track.classList.contains('carousel-track')).toBe(true);
        expect(first.classList.contains('carousel-slide')).toBe(true);
        track.scrollLeft = 120;
        track.dispatchEvent(new Event('scroll'));
        vi.runOnlyPendingTimers();
        track.dispatchEvent(new Event('scrollend'));
        expect(changes).toEqual([1]);
        expect(second.classList.contains('is-active')).toBe(true);
    } finally {
        controllerRegistry.destroy(root);
        vi.useRealTimers();
    }
    expect(root.hasAttribute('class')).toBe(false);
    expect(track.hasAttribute('class')).toBe(false);
    expect(first.hasAttribute('class')).toBe(false);
});

it('updates Vanilla gallery image alternatives and adds accessible zoom controls to existing markup', () => {
    document.body.innerHTML = `<div class="image-viewer"><div class="image-viewer-container">
        <div class="image-viewer-image-wrapper"><img class="image-viewer-image" src="/first.png" alt="First photo"></div>
        <div class="image-viewer-thumbnails"><button class="image-viewer-thumbnail is-active" data-image-src="/first.png"><img alt="First photo"></button>
        <button class="image-viewer-thumbnail" data-image-src="/second.png" data-image-alt="Blue lake"><img alt=""></button>
        <button class="image-viewer-thumbnail" data-image-src="/third.png"><img alt=""></button></div>
    </div></div>`;
    const host = document.querySelector<HTMLElement>('.image-viewer')!;
    const wrapper = host.querySelector<HTMLElement>('.image-viewer-image-wrapper')!;
    const photo = host.querySelector<HTMLImageElement>('.image-viewer-image')!;
    const [, second, third] = Array.from(host.querySelectorAll<HTMLButtonElement>('.image-viewer-thumbnail'));
    const controller = new LycoImageViewerController(host);
    try {
        expect(second?.getAttribute('aria-label')).toBe('View Blue lake');
        expect(third?.getAttribute('aria-label')).toBe('View image 3');
        second?.click();
        expect(photo.getAttribute('src')).toBe('/second.png');
        expect(photo.alt).toBe('Blue lake');
        host.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')?.click();
        expect(wrapper.style.transform).toContain('scale(1.25)');
        host.querySelector<HTMLButtonElement>('[aria-label="Reset zoom"]')?.click();
        expect(wrapper.style.transform).toContain('scale(1)');
    } finally {
        controller.destroy();
    }
    expect(host.querySelector('.image-viewer-zoom')).toBeNull();
    expect(photo.alt).toBe('First photo');
    expect(second?.hasAttribute('aria-label')).toBe(false);
});

it('aligns React and Vanilla Video docs snippets on lazy loading, title, and local child media', () => {
    for (const [Component, html] of [[StandardVideo, standardVideoHtml], [VerticalVideo, verticalVideoHtml]] as const) {
        const reactMarkup = renderToStaticMarkup(<Component/>);
        const container = document.createElement('div');
        container.innerHTML = html;
        const vanillaFrame = container.querySelector('iframe');
        document.body.innerHTML = reactMarkup;
        const reactFrame = document.querySelector('iframe');
        expect(vanillaFrame?.getAttribute('loading')).toBe('lazy');
        expect(reactFrame?.getAttribute('loading')).toBe('lazy');
        expect(vanillaFrame?.getAttribute('title')).toBe(reactFrame?.getAttribute('title'));
    }

    const localMarkup = renderToStaticMarkup(
        <Video aspectRatio="9 / 16">
            <video controls aria-label="Local sample video"/>
        </Video>,
    );
    expect(localMarkup).toContain('--lyco-video-ratio:9 / 16');
    expect(localMarkup).toContain('<video');
});
