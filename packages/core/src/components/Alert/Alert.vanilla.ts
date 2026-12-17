import {TimedDismiss} from '../../interaction/timed-dismiss';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import type {AlertCloseReason} from './Alert';

export function initLycoAlerts(root: ParentNode = document): void {
    const alerts = elementsInRoot<HTMLDivElement>(root, '.alert');
    alerts.forEach(alert => {
        if (controllerRegistry.get(alert, 'alert')) return;
        const durationAttr = alert.getAttribute('data-duration');
        const hasCloseBtn = alert.querySelector('.alert-close') !== null;

        if (durationAttr || hasCloseBtn) {
            controllerRegistry.register(alert, 'alert', new LycoAlertController(alert));
            alert.dataset.lycoInitialized = 'true';
        }
    });
}

class LycoAlertController extends BaseController {
    private readonly element: HTMLDivElement;

    constructor(element: HTMLDivElement) {
        super();
        this.element = element;
        const closeButton = [...element.querySelectorAll<HTMLButtonElement>('.alert-close')]
            .find(button => button.closest('.alert') === element);
        if (closeButton) this.listen(closeButton, 'click', () => this.close('dismiss'));

        const durationStr = element.getAttribute('data-duration');
        if (durationStr) {
            const duration = parseFloat(durationStr);
            if (Number.isFinite(duration) && duration > 0) {
                this.startTimer(duration);
            }
        }
    }

    private startTimer(durationSeconds: number): void {
        let progress = this.element.querySelector<HTMLDivElement>('.alert-progress');
        if (!progress) {
            progress = this.element.ownerDocument.createElement('div');
            progress.className = 'alert-progress';
            progress.style.animationDuration = `${durationSeconds}s`;
            this.element.appendChild(progress);
            const generated = progress;
            this.addCleanup(() => generated.remove());
        }

        const view = this.element.ownerDocument.defaultView;
        const dismiss = new TimedDismiss(durationSeconds * 1000, () => this.close('timeout'), view ? {
            now: () => Date.now(),
            set: (callback, delay) => view.setTimeout(callback, delay),
            clear: id => view.clearTimeout(id),
        } : undefined);
        this.addCleanup(() => dismiss.destroy());
        dismiss.start();
    }

    public close(reason: AlertCloseReason): void {
        controllerRegistry.destroy(this.element);
        const EventConstructor = this.element.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        this.element.dispatchEvent(new EventConstructor('lyco:alert-close', {bubbles: true, detail: {reason}}));
        this.element.remove();
    }
}


