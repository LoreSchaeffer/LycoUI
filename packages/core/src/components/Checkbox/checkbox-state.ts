export function onCheckboxReset(input: HTMLInputElement, getIndeterminate: () => boolean): () => void {
    const root = input.getRootNode();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const reset = (event: Event) => {
        if (event.target !== input.form) return;
        const timer = setTimeout(() => {
            timers.delete(timer);
            if (!event.defaultPrevented && event.target === input.form) input.indeterminate = getIndeterminate();
        }, 0);
        timers.add(timer);
    };
    root.addEventListener('reset', reset, true);
    return () => {
        root.removeEventListener('reset', reset, true);
        timers.forEach(timer => clearTimeout(timer));
    };
}
