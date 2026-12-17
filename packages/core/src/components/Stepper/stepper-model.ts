export function normalizeActiveStep(value: number, count: number): number {
    const index = Number.isFinite(value) ? Math.trunc(value) : 0;
    return Math.max(-1, Math.min(index, count));
}

export function stepState(index: number, active: number) {
    return {isActive: index === active, isCompleted: index < active};
}
