import {getContrastColor, getVariantColor} from '../../utils/theme';
import {createSafeSvg} from '../../utils/safe-content';
import {NOTIFICATION_CLOSE_SVG} from '../../utils/icons';
import {durationToMilliseconds} from '../../interaction/timed-dismiss';
import {bindToastPause, nextToastId, ToastStore, type ToastRecord} from '../../interaction/toast-store';

export type SnackbarDurationVanilla = 'short' | 'medium' | 'long' | number;

export interface VanillaSnackbarOptions {
    message: string | HTMLElement;
    variant?: string;
    icon?: string | HTMLElement;
    closable?: boolean;
    duration?: SnackbarDurationVanilla;
    isFlat?: boolean;
}

type ActiveSnackbar = VanillaSnackbarOptions & ToastRecord;

class LycoSnackbarManager {
    private stack?: HTMLDivElement;
    private readonly elements = new Map<string, {element: HTMLElement; releasePause(): void}>();
    private readonly store = new ToastStore<ActiveSnackbar>();
    private maximum = 5;

    constructor() {
        this.store.subscribe(() => this.sync());
    }

    public destroy(): void {
        this.store.destroy();
    }

    /** Set the maximum number for subsequent snackbars. */
    public setMaxSnackbars(maximum: number): void {
        this.maximum = maximum;
    }

    public show(options: VanillaSnackbarOptions): string {
        const id = nextToastId('snackbar');
        this.store.show({...options, id, isExiting: false}, durationToMilliseconds(options.duration), this.maximum);
        return id;
    }

    public close(id: string): void {
        this.store.close(id);
    }

    private getStack(): HTMLDivElement {
        if (this.stack) return this.stack;
        const stack = document.createElement('div');
        stack.className = 'snackbar-stack';
        stack.setAttribute('role', 'region');
        stack.setAttribute('aria-label', 'Snackbars');
        document.body.appendChild(stack);
        this.stack = stack;
        return stack;
    }

    private sync(): void {
        const items = this.store.getSnapshot();
        const ids = new Set(items.map(item => item.id));
        for (const [id, entry] of this.elements) {
            if (ids.has(id)) continue;
            entry.releasePause();
            entry.element.remove();
            this.elements.delete(id);
        }
        for (const item of items) {
            let entry = this.elements.get(item.id);
            if (!entry) {
                const element = this.render(item);
                this.getStack().appendChild(element);
                entry = {element, releasePause: bindToastPause(element, paused => this.store.pause(item.id, paused))};
                this.elements.set(item.id, entry);
            }
            entry.element.classList.toggle('is-exiting', item.isExiting);
        }
        if (!items.length) {
            this.stack?.remove();
            this.stack = undefined;
        }
    }

    private render(item: ActiveSnackbar): HTMLElement {
        const element = document.createElement('div');
        const variant = item.variant || 'secondary';
        element.id = item.id;
        element.className = 'snackbar';
        element.classList.toggle('snackbar-closable', Boolean(item.closable));
        element.classList.toggle('snackbar-flat', Boolean(item.isFlat));
        element.setAttribute('role', 'status');
        element.style.setProperty('--snackbar-color-base', getVariantColor(variant));
        element.style.setProperty('--snackbar-color-contrast', getContrastColor(variant));

        if (item.icon) {
            const icon = document.createElement('span');
            icon.className = 'snackbar-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.append(typeof item.icon === 'string' ? createSafeSvg(item.icon) ?? item.icon : item.icon);
            element.appendChild(icon);
            element.classList.add('has-icon');
        }
        const content = document.createElement('div');
        content.className = 'snackbar-content';
        content.append(item.message);
        element.appendChild(content);

        if (item.closable) {
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'snackbar-close';
            close.setAttribute('aria-label', 'Close');
            close.innerHTML = NOTIFICATION_CLOSE_SVG;
            close.addEventListener('click', () => this.close(item.id));
            element.appendChild(close);
        }
        return element;
    }
}

export const snackbar = new LycoSnackbarManager();
