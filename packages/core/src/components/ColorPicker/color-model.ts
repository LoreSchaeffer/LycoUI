export const defaultColor = '#000000';

export function normalizeColor(value: string): string | null {
    const hex = value.trim().match(/^#?([\da-f]{6})$/i);
    if (hex) return `#${hex[1].toUpperCase()}`;
    const rgb = value.trim().match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
    if (!rgb || rgb.slice(1).some(channel => Number(channel) > 255)) return null;
    return `#${rgb.slice(1).map(channel => Number(channel).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function normalizeSwatches(swatches: string[] = []): string[] {
    return [...new Set(swatches.map(normalizeColor).filter((value): value is string => value !== null))];
}

export function supportsNativeColor(doc: Document): boolean {
    const input = doc.createElement('input');
    input.type = 'color';
    return input.type === 'color';
}
