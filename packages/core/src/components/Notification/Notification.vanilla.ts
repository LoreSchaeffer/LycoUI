import type {NotificationPosition} from '../../types/types';
import {NOTIFICATION_CLOSE_SVG, NOTIFICATION_SEMANTIC_SVG} from '../../utils/icons';
import {createSafeSvg} from '../../utils/safe-content';
import {getVariantColor} from '../../utils/theme';
import {durationToMilliseconds} from '../../interaction/timed-dismiss';
import {bindToastPause, nextToastId, ToastStore, type ToastRecord} from '../../interaction/toast-store';

export type VanillaNotificationDuration = 'short' | 'medium' | 'long' | number;

export interface VanillaNotificationOptions {
    title?: string;
    description?: string | HTMLElement;
    /** @deprecated Use description. */
    message?: string | HTMLElement;
    variant?: string;
    icon?: string | HTMLElement | null;
    closable?: boolean;
    duration?: VanillaNotificationDuration;
    isFlat?: boolean;
}

type ActiveNotification = VanillaNotificationOptions & ToastRecord & {position: NotificationPosition; durationMs: number};

class LycoNotificationManager {
    private readonly stacks = new Map<NotificationPosition, HTMLDivElement>();
    private readonly elements = new Map<string, {element: HTMLElement; releasePause(): void}>();
    private readonly store = new ToastStore<ActiveNotification>();
    private position: NotificationPosition = 'bottom-right';
    private maximum = 5;

    constructor() {
        this.store.subscribe(() => this.sync());
    }

    public destroy(): void {
        this.store.destroy();
    }

    /** Change the default position for future notifications. */
    public setPosition(position: NotificationPosition): void {
        this.position = position;
    }

    /** Set the maximum number for subsequent notifications. */
    public setMaxNotifications(maximum: number): void {
        this.maximum = maximum;
    }

    public show(options: VanillaNotificationOptions): string {
        const id = nextToastId('notification');
        const durationMs = durationToMilliseconds(options.duration);
        this.store.show({...options, id, durationMs, isExiting: false, position: this.position}, durationMs, this.maximum);
        return id;
    }

    public close(id: string): void {
        this.store.close(id);
    }

    private getStack(position: NotificationPosition): HTMLDivElement {
        const existing = this.stacks.get(position);
        if (existing) return existing;
        const stack = document.createElement('div');
        stack.className = `notification-stack notification-stack-${position}`;
        stack.setAttribute('role', 'region');
        stack.setAttribute('aria-label', 'Notifications');
        document.body.appendChild(stack);
        this.stacks.set(position, stack);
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
                const stack = this.getStack(item.position);
                if (item.position.startsWith('bottom')) stack.appendChild(element);
                else stack.prepend(element);
                entry = {element, releasePause: bindToastPause(element, paused => this.store.pause(item.id, paused))};
                this.elements.set(item.id, entry);
            }
            entry.element.classList.toggle(`notification-enter-${item.position}`, !item.isExiting);
            entry.element.classList.toggle(`notification-exit-${item.position}`, item.isExiting);
            entry.element.classList.toggle('is-exiting', item.isExiting);
        }
        for (const [position, stack] of this.stacks) {
            if (stack.children.length) continue;
            stack.remove();
            this.stacks.delete(position);
        }
    }

    private render(item: ActiveNotification): HTMLElement {
        const element = document.createElement('div');
        const variant = item.variant || 'secondary';
        const closable = item.closable ?? true;
        const icon = item.icon !== undefined ? item.icon : NOTIFICATION_SEMANTIC_SVG[variant];
        element.id = item.id;
        element.className = 'notification';
        element.classList.toggle('notification-closable', closable);
        element.classList.toggle('notification-flat', Boolean(item.isFlat));
        element.setAttribute('role', 'status');
        element.style.setProperty('--notification-color-base', getVariantColor(variant));

        if (icon) {
            const span = document.createElement('span');
            span.className = 'notification-icon';
            span.setAttribute('aria-hidden', 'true');
            span.append(typeof icon === 'string' ? createSafeSvg(icon) ?? icon : icon);
            element.appendChild(span);
            element.classList.add('has-icon');
        }
        const body = document.createElement('div');
        body.className = 'notification-body';
        if (item.title) {
            const title = document.createElement('strong');
            title.className = 'notification-title';
            title.textContent = item.title;
            body.appendChild(title);
        }
        const description = item.description ?? item.message;
        if (description !== undefined) {
            const content = document.createElement('div');
            content.className = 'notification-message';
            content.append(description);
            body.appendChild(content);
        }
        element.appendChild(body);

        if (closable) {
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'notification-close';
            close.setAttribute('aria-label', 'Close notification');
            close.innerHTML = NOTIFICATION_CLOSE_SVG;
            close.addEventListener('click', () => this.close(item.id));
            element.appendChild(close);
        }
        if (item.durationMs > 0) {
            const progress = document.createElement('div');
            progress.className = 'notification-progress';
            const bar = document.createElement('div');
            bar.className = 'notification-progress-bar';
            bar.style.animationDuration = `${item.durationMs / 1000}s`;
            progress.appendChild(bar);
            element.appendChild(progress);
        }
        return element;
    }
}

export const notification = new LycoNotificationManager();
