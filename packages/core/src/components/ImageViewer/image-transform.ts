import {BaseController} from '../../vanilla/BaseController';
import {canZoom, clampTransform, initialTransform, zoomTransform, type ImageTransform, type ZoomAction} from './gallery-model';

export class ImageTransformController extends BaseController {
    public value = initialTransform;
    private drag?: {id: number; x: number; y: number};
    private readonly wrapper: HTMLElement;
    private readonly onChange: (value: ImageTransform, dragging: boolean) => void;

    constructor(wrapper: HTMLElement, onChange: (value: ImageTransform, dragging: boolean) => void) {
        super();
        this.wrapper = wrapper;
        this.onChange = onChange;
        this.listen(wrapper, 'wheel', event => {
            const wheel = event as WheelEvent;
            if (!wheel.deltaY) return;
            wheel.preventDefault();
            this.zoom(wheel.deltaY < 0 ? 'in' : 'out', 0.1);
        }, {passive: false});
        this.listen(wrapper, 'pointerdown', event => this.start(event as PointerEvent));
        this.listen(wrapper, 'pointermove', event => this.move(event as PointerEvent));
        this.listen(wrapper, 'pointerup', event => this.end(event as PointerEvent));
        this.listen(wrapper, 'pointercancel', event => this.end(event as PointerEvent));
        this.listen(wrapper, 'lostpointercapture', event => this.end(event as PointerEvent));

        const resize = () => this.update(clampTransform(this.value, wrapper));
        const view = wrapper.ownerDocument.defaultView;
        const Observer = view?.ResizeObserver;
        if (Observer) {
            const observer = new Observer(resize);
            if (wrapper.parentElement) observer.observe(wrapper.parentElement);
            const image = wrapper.querySelector('img');
            if (image) observer.observe(image);
            this.addCleanup(() => observer.disconnect());
        } else if (view) {
            this.listen(view, 'resize', resize);
        }
    }

    public zoom(action: ZoomAction, increment?: number): void {
        if (!canZoom(this.value, action)) return;
        const next = zoomTransform(this.value, action, this.wrapper, increment);
        if (next.scale <= 1) this.releaseDrag();
        this.update(next);
    }

    public reset(): void {
        this.releaseDrag();
        this.update(initialTransform);
    }

    private start(event: PointerEvent): void {
        if (event.button !== 0 || this.drag || this.value.scale <= 1) return;
        this.drag = {id: event.pointerId, x: event.clientX - this.value.x, y: event.clientY - this.value.y};
        this.wrapper.setPointerCapture?.(event.pointerId);
        this.onChange(this.value, true);
    }

    private move(event: PointerEvent): void {
        if (!this.drag || this.drag.id !== event.pointerId) return;
        this.update(clampTransform({...this.value, x: event.clientX - this.drag.x, y: event.clientY - this.drag.y}, this.wrapper));
    }

    private end(event: PointerEvent): void {
        if (this.drag?.id !== event.pointerId) return;
        this.releaseDrag();
        this.onChange(this.value, false);
    }

    private releaseDrag(): void {
        const drag = this.drag;
        this.drag = undefined;
        if (drag && this.wrapper.hasPointerCapture?.(drag.id)) this.wrapper.releasePointerCapture(drag.id);
    }

    private update(next: ImageTransform): void {
        if (this.value.scale === next.scale && this.value.x === next.x && this.value.y === next.y) return;
        this.value = next;
        this.onChange(next, Boolean(this.drag));
    }

    public override destroy(): void {
        this.releaseDrag();
        super.destroy();
    }
}
