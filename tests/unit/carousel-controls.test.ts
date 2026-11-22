import {afterEach, expect, it, vi} from 'vitest';
import {initLycoCarousels} from '../../packages/core/src/components/Carousel/Carousel.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

afterEach(() => vi.unstubAllGlobals());

it('reuses authored arrows and dots and puts them back into their original state on destroy', () => {
    vi.stubGlobal('ResizeObserver', class {observe() {} disconnect() {}});
    const host = document.createElement('section');
    host.className = 'carousel';
    host.innerHTML = `
        <div class="carousel-track"><div class="carousel-slide">One</div><div class="carousel-slide">Two</div></div>
        <button class="carousel-arrow carousel-arrow-prev" aria-label="Back">Back</button>
        <button class="carousel-arrow carousel-arrow-next" aria-label="Forward">Forward</button>
        <div class="carousel-dots"><button class="carousel-dot" aria-label="Second" data-index="1"></button></div>`;
    document.body.append(host);
    host.querySelector<HTMLElement>('.carousel-track')!.scrollTo = vi.fn();
    const next = host.querySelector<HTMLButtonElement>('.carousel-arrow-next')!;
    const authoredDot = host.querySelector<HTMLButtonElement>('.carousel-dot')!;
    const changed = vi.fn();
    host.addEventListener('lyco:carousel-change', changed);
    try {
        initLycoCarousels(host);
        initLycoCarousels(host);
        expect(host.querySelectorAll('.carousel-arrow-next')).toHaveLength(1);
        expect(host.querySelectorAll('.carousel-dots')).toHaveLength(1);
        expect(host.querySelectorAll('.carousel-dot')).toHaveLength(2);
        next.click();
        expect(changed).toHaveBeenCalledTimes(1);
        expect(authoredDot.hasAttribute('aria-current')).toBe(true);
        controllerRegistry.destroy(host);
        expect(host.querySelectorAll('.carousel-dot')).toHaveLength(1);
        expect(host.querySelector('.carousel-dot')).toBe(authoredDot);
        expect(next.hasAttribute('disabled')).toBe(false);
        expect(next.hasAttribute('type')).toBe(false);
        expect(authoredDot.hasAttribute('aria-current')).toBe(false);
    } finally {
        controllerRegistry.destroy(host);
        host.remove();
    }
});

it('leaves an enabled dot in the tab order when the active authored dot is disabled', () => {
    const root = document.createElement('section');
    root.className = 'carousel';
    root.innerHTML = '<div class="carousel-track"><div class="carousel-slide">One</div><div class="carousel-slide">Two</div></div><div class="carousel-dots"><button class="carousel-dot" disabled></button><button class="carousel-dot"></button></div>';
    document.body.append(root);
    root.querySelector<HTMLElement>('.carousel-track')!.scrollTo = vi.fn();
    try {
        initLycoCarousels(root);
        const [first, second] = root.querySelectorAll<HTMLButtonElement>('.carousel-dot');
        expect(first?.getAttribute('aria-current')).toBe('true');
        expect(first?.tabIndex).toBe(-1);
        expect(second?.tabIndex).toBe(0);
    } finally {
        controllerRegistry.destroy(root);
        root.remove();
    }
});
