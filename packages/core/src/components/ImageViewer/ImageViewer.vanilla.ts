import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {
    canZoom, galleryImageAlt, galleryThumbnailName, imageTransformStyle, initialTransform, nextGalleryIndex,
    zoomControls, type ImageTransform, type ZoomAction,
} from './gallery-model';
import {ImageTransformController} from './image-transform';

interface LycoImageViewerElement extends HTMLElement {
    lycoImageViewer?: LycoImageViewerController;
    lycoModal?: {hide(): void};
}

export function initLycoImageViewers(root: ParentNode = document): void {
    for (const viewer of elementsInRoot(root, '.image-viewer:not([data-lyco-react])')) {
        if (controllerRegistry.get(viewer, 'gallery') || viewer.querySelector('.image-viewer-container[data-lyco-react]')) continue;
        const controller = new LycoImageViewerController(viewer);
        (viewer as LycoImageViewerElement).lycoImageViewer = controller;
        controllerRegistry.register(viewer, 'gallery', controller);
        viewer.dataset.lycoInitialized = 'true';
    }
}

export class LycoImageViewerController extends BaseController {
    private readonly viewer: LycoImageViewerElement;
    private readonly mainImage: HTMLImageElement | null;
    private readonly previous: HTMLButtonElement | null;
    private readonly next: HTMLButtonElement | null;
    private readonly thumbnails: HTMLButtonElement[];
    private readonly firstImageAlt: string | null;
    private readonly initialIndex: number;
    private readonly transform?: ImageTransformController;
    private readonly zoomButtons = new Map<ZoomAction, HTMLButtonElement>();
    private currentIndex: number;

    constructor(viewer: LycoImageViewerElement) {
        super();
        this.viewer = viewer;
        const backdrop = viewer.querySelector<HTMLElement>('.image-viewer-container');
        const wrapper = viewer.querySelector<HTMLElement>('.image-viewer-image-wrapper');
        this.mainImage = viewer.querySelector('.image-viewer-image');
        this.firstImageAlt = this.mainImage?.getAttribute('alt') ?? null;
        this.previous = viewer.querySelector('.image-viewer-nav-prev');
        this.next = viewer.querySelector('.image-viewer-nav-next');
        this.thumbnails = Array.from(viewer.querySelectorAll('.image-viewer-thumbnail'));
        this.initialIndex = Math.max(0, this.thumbnails.findIndex(button => button.classList.contains('is-active')));
        this.currentIndex = this.initialIndex;
        this.addCleanup(preserveDomAttributes(viewer, ['aria-label']));
        if (!viewer.hasAttribute('aria-label') && !viewer.hasAttribute('aria-labelledby')) viewer.setAttribute('aria-label', 'Image viewer');
        if (this.mainImage) {
            this.addCleanup(preserveDomAttributes(this.mainImage, ['src', 'alt']));
            this.listen(this.mainImage, 'dragstart', event => event.preventDefault());
        }

        const close = viewer.querySelector<HTMLButtonElement>('.image-viewer-close');
        if (close) this.prepareButton(close, 'Close');
        for (const [button, direction, label] of [
            [this.previous, -1, 'Previous image'], [this.next, 1, 'Next image'],
        ] as const) {
            if (!button) continue;
            this.prepareButton(button, label);
            this.addCleanup(preserveDomAttributes(button, ['hidden', 'aria-disabled', 'tabindex']));
            this.listen(button, 'click', () => {
                if (button.getAttribute('aria-disabled') !== 'true') this.goTo(nextGalleryIndex(this.currentIndex, this.thumbnails.length, direction, false));
            });
        }

        this.thumbnails.forEach((thumb, index) => {
            this.prepareButton(thumb, galleryThumbnailName(this.getThumbnailAlt(index), index));
            this.addCleanup(preserveDomAttributes(thumb, ['class', 'aria-current']));
            this.listen(thumb, 'click', () => this.goTo(index));
        });

        if (wrapper && backdrop) {
            const stage = this.ensureStage(wrapper);
            this.setupZoom(backdrop, close);
            this.addCleanup(preserveDomAttributes(wrapper, ['style', 'data-zoomed', 'data-dragging']));
            this.transform = new ImageTransformController(wrapper, (value, dragging) => this.renderTransform(wrapper, value, dragging));
            this.addCleanup(() => this.transform?.destroy());
            this.renderTransform(wrapper, initialTransform, false);
            let pointerDownInsideMedia = false;
            const isBackdropTarget = (target: EventTarget | null) => target === backdrop || target === stage;
            this.listen(backdrop, 'pointerdown', event => {
                pointerDownInsideMedia = !isBackdropTarget(event.target);
            });
            this.listen(backdrop, 'click', event => {
                const wasInsideMedia = pointerDownInsideMedia;
                pointerDownInsideMedia = false;
                if (wasInsideMedia) return;
                if (isBackdropTarget(event.target)) this.viewer.lycoModal?.hide();
            });
        }

        const Observer = viewer.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(() => {
            if (viewer.style.display === 'none' || viewer.classList.contains('hidden') || viewer.hidden) this.goTo(this.initialIndex);
        });
        observer?.observe(viewer, {attributes: true, attributeFilter: ['style', 'class', 'hidden']});
        this.addCleanup(() => observer?.disconnect());
        this.renderGallery();
    }

    private prepareButton(button: HTMLButtonElement, label: string): void {
        this.addCleanup(preserveDomAttributes(button, ['type', 'aria-label']));
        if (!button.hasAttribute('type')) button.type = 'button';
        if (!button.hasAttribute('aria-label') && !button.hasAttribute('aria-labelledby')) button.setAttribute('aria-label', label);
    }

    private ensureStage(wrapper: HTMLElement): HTMLElement {
        const authored = wrapper.parentElement;
        if (authored?.classList.contains('image-viewer-stage')) return authored;
        const stage = this.viewer.ownerDocument.createElement('div');
        stage.className = 'image-viewer-stage';
        wrapper.before(stage);
        stage.append(wrapper);
        this.addCleanup(() => stage.replaceWith(wrapper));
        return stage;
    }

    private setupZoom(backdrop: HTMLElement, close: HTMLButtonElement | null): void {
        const toolbar = this.viewer.ownerDocument.createElement('div');
        toolbar.className = 'image-viewer-zoom';
        toolbar.setAttribute('role', 'group');
        toolbar.setAttribute('aria-label', 'Image zoom');
        for (const {action, label, text} of zoomControls) {
            const button = this.viewer.ownerDocument.createElement('button');
            button.type = 'button';
            button.setAttribute('aria-label', label);
            button.textContent = text;
            toolbar.append(button);
            this.zoomButtons.set(action, button);
            this.listen(button, 'click', () => this.transform?.zoom(action));
        }
        if (close?.parentElement === backdrop) close.after(toolbar);
        else backdrop.prepend(toolbar);
        this.addCleanup(() => toolbar.remove());
    }

    private renderTransform(wrapper: HTMLElement, value: ImageTransform, dragging: boolean): void {
        wrapper.style.transform = imageTransformStyle(value);
        wrapper.toggleAttribute('data-zoomed', value.scale > 1);
        wrapper.toggleAttribute('data-dragging', dragging);
        for (const [action, button] of this.zoomButtons) button.setAttribute('aria-disabled', String(!canZoom(value, action)));
    }

    private getThumbnailAlt(index: number): string | undefined {
        const thumb = this.thumbnails[index];
        const alt = thumb?.getAttribute('data-image-alt') ?? (thumb?.querySelector('img')?.alt || null);
        return alt ?? (index === this.initialIndex ? this.firstImageAlt ?? undefined : undefined);
    }

    private goTo(index: number): void {
        this.transform?.reset();
        if (index === this.currentIndex) return;
        this.currentIndex = index;
        this.renderGallery();
    }

    private renderGallery(): void {
        const thumb = this.thumbnails[this.currentIndex];
        if (thumb && this.mainImage) {
            const src = thumb.getAttribute('data-image-src') ?? thumb.querySelector('img')?.getAttribute('src');
            if (src) this.mainImage.setAttribute('src', src);
            this.mainImage.alt = galleryImageAlt(this.getThumbnailAlt(this.currentIndex), this.currentIndex);
        }
        for (const [button, atEdge] of [
            [this.previous, this.currentIndex === 0], [this.next, this.currentIndex === this.thumbnails.length - 1],
        ] as const) {
            if (!button) continue;
            button.hidden = this.thumbnails.length <= 1;
            button.setAttribute('aria-disabled', String(atEdge));
            button.tabIndex = atEdge ? -1 : 0;
        }
        this.thumbnails.forEach((thumbnail, index) => {
            const active = index === this.currentIndex;
            thumbnail.classList.toggle('is-active', active);
            if (active) thumbnail.setAttribute('aria-current', 'true');
            else thumbnail.removeAttribute('aria-current');
        });
    }

    public override destroy(): void {
        super.destroy();
        delete this.viewer.dataset.lycoInitialized;
        delete this.viewer.lycoImageViewer;
    }
}



