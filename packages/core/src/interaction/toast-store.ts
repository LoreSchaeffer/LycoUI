import {TimedDismiss} from './timed-dismiss';

export interface ToastRecord {
    id: string;
    isExiting: boolean;
}

export function appendWithMaximum<T extends {id: string}>(items: readonly T[], next: T, maximum: number): {items: T[]; evicted: T[]} {
    const combined = [...items, next];
    const keep = Math.max(1, Math.trunc(maximum) || 1);
    const evicted = combined.slice(0, Math.max(0, combined.length - keep));
    return {items: combined.slice(-keep), evicted};
}

let toastCount = 0;
export function nextToastId(type: 'notification' | 'snackbar'): string {
    return `${type}-${++toastCount}`;
}

export class ToastStore<T extends ToastRecord> {
    private items: readonly T[] = [];
    private readonly timers = new Map<string, TimedDismiss>();
    private readonly exitTimers = new Map<string, number>();
    private readonly listeners = new Set<() => void>();

    readonly getSnapshot = (): readonly T[] => this.items;

    readonly subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    show(item: T, duration: number, maximum: number): void {
        const next = appendWithMaximum(this.items, item, maximum);
        for (const evicted of next.evicted) this.cancelTimers(evicted.id);
        const timer = new TimedDismiss(duration, () => this.close(item.id));
        this.timers.set(item.id, timer);
        this.update(next.items);
        timer.start();
    }

    readonly close = (id: string): void => {
        const item = this.items.find(toast => toast.id === id);
        if (!item || item.isExiting) return;
        this.cancelTimers(id);
        const remove = () => {
            this.exitTimers.delete(id);
            this.update(this.items.filter(toast => toast.id !== id));
        };
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            remove();
            return;
        }
        this.exitTimers.set(id, window.setTimeout(remove, 300));
        this.update(this.items.map(toast => toast === item ? {...toast, isExiting: true} : toast));
    };

    readonly pause = (id: string, paused: boolean): void => {
        const timer = this.timers.get(id);
        if (paused) timer?.pause();
        else timer?.resume();
    };

    destroy(): void {
        for (const item of this.items) this.cancelTimers(item.id);
        if (this.items.length) this.update([]);
    }

    private update(items: readonly T[]): void {
        this.items = items;
        for (const listener of this.listeners) listener();
    }

    private cancelTimers(id: string): void {
        this.timers.get(id)?.destroy();
        this.timers.delete(id);
        const exit = this.exitTimers.get(id);
        if (exit !== undefined) window.clearTimeout(exit);
        this.exitTimers.delete(id);
    }
}

export function bindToastPause(toast: HTMLElement, update: (paused: boolean) => void): () => void {
    let hovered = toast.matches(':hover');
    let focused = toast.contains(toast.ownerDocument.activeElement);
    const reconcile = () => {
        const paused = hovered || focused;
        toast.toggleAttribute('data-timer-paused', paused);
        update(paused);
    };
    const enter = () => {
        hovered = true;
        reconcile();
    };
    const leave = () => {
        hovered = false;
        reconcile();
    };
    const focus = () => {
        focused = true;
        reconcile();
    };
    const blur = (event: FocusEvent) => {
        focused = toast.contains(event.relatedTarget as Node | null);
        reconcile();
    };
    toast.addEventListener('mouseenter', enter);
    toast.addEventListener('mouseleave', leave);
    toast.addEventListener('focusin', focus);
    toast.addEventListener('focusout', blur);
    if (hovered || focused) reconcile();
    return () => {
        toast.removeEventListener('mouseenter', enter);
        toast.removeEventListener('mouseleave', leave);
        toast.removeEventListener('focusin', focus);
        toast.removeEventListener('focusout', blur);
    };
}
