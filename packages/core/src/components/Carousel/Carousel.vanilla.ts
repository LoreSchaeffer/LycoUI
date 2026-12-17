import {canLoop} from './carousel-model';
import {carouselKeyDirection, CarouselTrack, notifyCarouselChange} from './carousel-track';
import {createCarouselControls, renderCarouselState, type CarouselControls} from './CarouselRenderer';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {applyInertFallback} from '../../interaction/inert-fallback';

const slideSelector = ':scope > .carousel-slide, :scope > [data-lyco-carousel-slide]';

export class LycoCarouselController extends BaseController {
    private readonly root: HTMLElement;
    private readonly slides: HTMLElement[];
    private readonly controls: CarouselControls;
    private readonly infinite: boolean;
    private readonly scrolling: CarouselTrack;

    constructor(root: HTMLElement) {
        super();
        this.root = root;
        this.infinite = root.dataset.infinite === 'true';
        this.addCleanup(preserveDomAttributes(root, ['class', 'role', 'aria-roledescription', 'aria-label', 'tabindex']));
        root.classList.add('carousel');
        if (root.dataset.centerMode === 'true') root.classList.add('carousel-center-mode');
        root.setAttribute('role', 'region');
        root.setAttribute('aria-roledescription', 'carousel');
        if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', 'Carousel');
        if (!root.hasAttribute('tabindex')) root.tabIndex = 0;

        const authoredTrack = root.querySelector<HTMLElement>(':scope > .carousel-track, :scope > [data-lyco-carousel-track]');
        const track = authoredTrack ?? root.ownerDocument.createElement('div');
        if (authoredTrack) this.addCleanup(preserveDomAttributes(track, ['class']));
        else {
            const slides = Array.from(root.querySelectorAll<HTMLElement>(slideSelector));
            for (const slide of slides) {
                const anchor = root.ownerDocument.createComment('lyco-carousel-slide');
                slide.before(anchor);
                track.append(slide);
                this.addCleanup(() => {
                    if (anchor.parentNode) anchor.replaceWith(slide);
                });
            }
            root.append(track);
            this.addCleanup(() => track.remove());
        }

        track.classList.add('carousel-track');
        this.slides = Array.from(track.querySelectorAll<HTMLElement>(slideSelector));
        this.slides.forEach((slide, index) => {
            this.addCleanup(preserveDomAttributes(slide, ['class', 'role', 'aria-roledescription', 'aria-label', 'aria-hidden']));
            slide.classList.add('carousel-slide');
            slide.setAttribute('role', 'group');
            slide.setAttribute('aria-roledescription', 'slide');
            slide.setAttribute('aria-label', `${index + 1} of ${this.slides.length}`);
            slide.removeAttribute('aria-hidden');
        });

        if (canLoop(this.slides.length, this.infinite)) {
            track.prepend(this.createClone(this.slides[this.slides.length - 1]!));
            track.append(this.createClone(this.slides[0]!));
        }

        this.controls = createCarouselControls(root, this.slides.length, root.dataset.showArrows !== 'false', root.dataset.showDots !== 'false');
        this.scrolling = new CarouselTrack(track, this.slides.length, this.infinite, index => {
            this.render(index);
            notifyCarouselChange(root, index);
        });
        this.addCleanup(() => this.scrolling.destroy());
        this.addCleanup(() => this.controls.destroy());
        if (this.controls.previous) this.listen(this.controls.previous, 'click', () => this.scrolling.move(-1));
        if (this.controls.next) this.listen(this.controls.next, 'click', () => this.scrolling.move(1));
        if (this.controls.dots) this.listen(this.controls.dots, 'click', event => {
            const dot = (event.target as Element).closest<HTMLButtonElement>('button.carousel-dot');
            if (!dot || dot.disabled || dot.hidden) return;
            const index = this.controls.indicators.indexOf(dot);
            if (index >= 0) this.goTo(index);
        });
        this.listen(root, 'keydown', event => {
            const direction = carouselKeyDirection(event as KeyboardEvent, root);
            if (direction === undefined) return;
            event.preventDefault();
            this.scrolling.move(direction);
        });
        this.render(0);
    }

    private createClone(slide: HTMLElement): HTMLElement {
        const clone = slide.cloneNode(true) as HTMLElement;
        clone.dataset.lycoCarouselClone = 'true';
        clone.setAttribute('aria-hidden', 'true');
        clone.setAttribute('inert', '');
        this.addCleanup(applyInertFallback(clone));
        this.addCleanup(() => clone.remove());
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
        return clone;
    }

    public goTo(index: number): void {
        this.scrolling.goTo(index);
    }

    private render(index: number): void {
        this.slides.forEach((slide, position) => slide.classList.toggle('is-active', position === index));
        const clones = elementsInRoot(this.root, '.carousel-track > [data-lyco-carousel-clone]')
            .filter(clone => clone.parentElement?.parentElement === this.root);
        if (clones.length === 2) {
            clones[0]?.classList.toggle('is-active', index === this.slides.length - 1);
            clones[1]?.classList.toggle('is-active', index === 0);
        }
        renderCarouselState(this.controls, index, this.slides.length, this.infinite);
    }
}

export function initLycoCarousels(root: ParentNode = document): void {
    const selector = '.carousel:not([data-lyco-react]), [data-lyco-carousel]:not([data-lyco-react])';
    for (const carousel of elementsInRoot(root, selector)) {
        if (!controllerRegistry.get(carousel, 'carousel')) {
            controllerRegistry.register(carousel, 'carousel', new LycoCarouselController(carousel));
        }
    }
}
