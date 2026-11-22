import {useMemo, useSyncExternalStore} from 'react';
import {observePickerViewport, pickerCompactQuery, supportsNativePickerInput, type NativePickerType} from './picker-mode';

const subscribe = (onChange: () => void) => observePickerViewport(window.matchMedia?.(pickerCompactQuery), onChange);
const getSnapshot = () => window.matchMedia?.(pickerCompactQuery).matches ?? false;
const getServerSnapshot = () => false;

export function usePickerMode(type: NativePickerType) {
    const compact = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const native = useMemo(() => compact && supportsNativePickerInput(document, type), [compact, type]);
    return {compact, native};
}
