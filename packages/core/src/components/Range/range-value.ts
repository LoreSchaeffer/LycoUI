function parseNumber(value: number | string, fallback: number): number {
    const number = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
    return Number.isFinite(number) ? number : fallback;
}

export function getRangeState(lower: number | string, upper: number | string, current: number | string) {
    const min = parseNumber(lower, 0);
    const max = Math.max(min, parseNumber(upper, 100));
    const value = Math.max(min, Math.min(max, parseNumber(current, min / 2 + max / 2)));
    const span = max - min;
    const ratio = span === Infinity
        ? (value / 2 - min / 2) / (max / 2 - min / 2)
        : span > 0 ? (value - min) / span : 0;

    return {min, max, value, percent: ratio * 100};
}

export function listenForRangeReset(input: HTMLInputElement, sync: () => void): () => void {
    const form = input.form;
    const owner = input.ownerDocument.defaultView;
    if (!form || !owner) return () => {};

    const pending = new Set<number>();
    const onReset = (event: Event) => {
        // The browser resets values after dispatching the cancelable reset event.
        const timer = owner.setTimeout(() => {
            pending.delete(timer);
            if (!event.defaultPrevented && input.form === form) sync();
        });
        pending.add(timer);
    };
    form.addEventListener('reset', onReset);

    return () => {
        form.removeEventListener('reset', onReset);
        pending.forEach(timer => owner.clearTimeout(timer));
        pending.clear();
    };
}
