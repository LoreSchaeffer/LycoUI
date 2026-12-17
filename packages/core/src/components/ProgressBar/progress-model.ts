export function normalizeProgress(value: number, max: number) {
    const maximum = Number.isFinite(max) && max > 0 ? max : 100;
    const current = Number.isFinite(value) ? Math.min(maximum, Math.max(0, value)) : 0;
    return {value: current, max: maximum, fraction: current / maximum};
}
