import {breakpoints} from '../../styles/breakpoints';

export type NativePickerType = 'date' | 'time' | 'datetime-local';

export const pickerCompactQuery = `(max-width: ${breakpoints.md})`;

export function supportsNativePickerInput(document: Document, type: NativePickerType): boolean {
    const probe = document.createElement('input');
    probe.type = type;
    probe.value = 'invalid';
    return probe.type === type && probe.value === '';
}

export function observePickerViewport(query: MediaQueryList | undefined, onChange: () => void): () => void {
    if (!query) return () => {};
    if (query.addEventListener) {
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }
    query.addListener(onChange);
    return () => query.removeListener(onChange);
}
