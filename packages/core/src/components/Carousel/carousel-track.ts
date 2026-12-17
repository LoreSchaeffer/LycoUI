import {canLoop, nextIndex, toDomIndex, toLogicalIndex} from './carousel-model';

export function carouselKeyDirection(event: KeyboardEvent, root: HTMLElement): 1 | -1 | undefined {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.target as Element | null;
    if (target?.closest('.carousel, [data-lyco-carousel]') !== root) return;
    const control = target.closest('input, textarea, select, [role="slider"], [role="spinbutton"], [contenteditable]:not([contenteditable="false"])');
    if (control) {
        if ((control.localName === 'input' || control.localName === 'textarea')) {
            const field = control as HTMLInputElement | HTMLTextAreaElement;
            if (typeof field.selectionStart === 'number' && field.selectionStart === field.selectionEnd) {
                const atStart = field.selectionStart === 0;
                const atEnd = field.selectionEnd === field.value.length;
                if ((event.key === 'ArrowLeft' && atStart) || (event.key === 'ArrowRight' && atEnd)) event.preventDefault();
            }
        }
        return;
    }
    const rtl = root.ownerDocument.defaultView?.getComputedStyle(root).direction === 'rtl';
    return (event.key === 'ArrowRight') !== rtl ? 1 : -1;
}

export function notifyCarouselChange(root: HTMLElement, index: number): void {
    const Event = root.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
    root.dispatchEvent(new Event('lyco:carousel-change', {bubbles: true, detail: {index}}));
}

export class CarouselTrack {
    private index: number;
    private scrollTimer?: number;
    private pendingTarget?: number;
    private readonly view: Window | null;
    private readonly observer?: ResizeObserver;
    private readonly track: HTMLElement;
    private readonly count: number;
    private readonly infinite: boolean;
    private readonly onChange: (index: number) => void;

    constructor(track: HTMLElement, count: number, infinite: boolean, onChange: (index: number) => void, initialIndex = 0) {
        this.track = track;
        this.count = count;
        this.infinite = infinite;
        this.onChange = onChange;
        this.index = Math.max(0, Math.min(initialIndex, count - 1));
        const view = track.ownerDocument.defaultView;
        this.view = view;
        const Observer = view?.ResizeObserver;
        if (Observer) {
            this.observer = new Observer(this.align);
            this.observer.observe(track);
        } else {
            view?.addEventListener('resize', this.align);
        }
        track.addEventListener('scroll', this.onScroll, {passive: true});
        track.addEventListener('scrollend', this.onScrollEnd);
        track.addEventListener('pointerdown', this.clearPendingTarget, {passive: true});
        track.addEventListener('wheel', this.clearPendingTarget, {passive: true});
        track.addEventListener('touchstart', this.clearPendingTarget, {passive: true});
        if (this.index !== initialIndex) onChange(this.index);
        if (canLoop(count, infinite) || this.index !== 0) this.align();
    }

    public goTo(index: number, direction?: 1 | -1): void {
        if (!Number.isFinite(index) || this.count === 0) return;
        const logical = Math.max(0, Math.min(Math.trunc(index), this.count - 1));
        if (logical === this.index) return;
        let target = toDomIndex(logical, this.count, this.infinite);
        if (canLoop(this.count, this.infinite)) {
            if (direction === 1 && this.index === this.count - 1) target = this.count + 1;
            if (direction === -1 && this.index === 0) target = 0;
        }
        this.clearScrollTimer();
        this.pendingTarget = target;
        this.scrollTo(target, 'smooth');
        this.commit(logical);
    }

    public move(direction: 1 | -1): void {
        this.goTo(nextIndex(this.index, this.count, direction, this.infinite), direction);
    }

    private getCenter(item: HTMLElement): number {
        const start = item.offsetParent === this.track ? item.offsetLeft : item.offsetLeft - this.track.offsetLeft;
        return start + item.clientWidth / 2;
    }

    private scrollTo(index: number, behavior: ScrollBehavior): void {
        const item = this.track.children[index] as HTMLElement | undefined;
        if (!item) return;
        const left = this.getCenter(item) - this.track.clientWidth / 2;
        const reduced = this.view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (typeof this.track.scrollTo === 'function') this.track.scrollTo({left, behavior: reduced ? 'auto' : behavior});
        else this.track.scrollLeft = left;
    }

    private commit(index: number): void {
        if (index === this.index) return;
        this.index = index;
        this.onChange(index);
    }

    private readonly align = (): void => this.scrollTo(toDomIndex(this.index, this.count, this.infinite), 'auto');

    private clearScrollTimer(): void {
        if (this.scrollTimer === undefined) return;
        this.view?.clearTimeout(this.scrollTimer);
        this.scrollTimer = undefined;
    }

    private readonly clearPendingTarget = (): void => {
        this.pendingTarget = undefined;
    };

    private readonly onScroll = (): void => {
        // Older browsers expose no scrollend event. Wait until scrolling stops before confirming a slide.
        this.clearScrollTimer();
        this.scrollTimer = this.view?.setTimeout(this.sync, 120);
    };

    private readonly onScrollEnd = (): void => {
        this.pendingTarget = undefined;
        this.sync();
    };

    private readonly sync = (): void => {
        this.clearScrollTimer();
        if (!this.count || !this.track.clientWidth) return;
        const center = this.track.scrollLeft + this.track.clientWidth / 2;
        let closest = 0;
        let distance = Infinity;
        Array.from(this.track.children).forEach((child, index) => {
            const offset = Math.abs(center - this.getCenter(child as HTMLElement));
            if (offset >= distance) return;
            distance = offset;
            closest = index;
        });
        if (this.pendingTarget !== undefined) {
            if (closest !== this.pendingTarget) return;
            this.pendingTarget = undefined;
        }
        this.commit(toLogicalIndex(closest, this.count, this.infinite));
        if (canLoop(this.count, this.infinite) && (closest === 0 || closest === this.count + 1)) this.align();
    };

    public destroy(): void {
        this.clearScrollTimer();
        this.observer?.disconnect();
        this.view?.removeEventListener('resize', this.align);
        this.track.removeEventListener('scroll', this.onScroll);
        this.track.removeEventListener('scrollend', this.onScrollEnd);
        this.track.removeEventListener('pointerdown', this.clearPendingTarget);
        this.track.removeEventListener('wheel', this.clearPendingTarget);
        this.track.removeEventListener('touchstart', this.clearPendingTarget);
    }
}
