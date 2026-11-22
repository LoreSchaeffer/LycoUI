import {type RefObject, useCallback, useLayoutEffect, useRef, useState} from 'react';

interface PickerFieldOptions<T> {
    value?: T | null;
    defaultValue: T | null;
    onChange?: (value: T | null) => void;
    inputRef: RefObject<HTMLInputElement | null>;
    name?: string;
    serialize: (value: T) => string;
}

export function usePickerField<T>({value, defaultValue, onChange, inputRef, name, serialize}: PickerFieldOptions<T>) {
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const controlled = value !== undefined;
    const committedValue = controlled ? value : uncontrolledValue;
    const serialized = committedValue === null ? '' : serialize(committedValue);
    const resetValue = controlled ? serialized : defaultValue === null ? '' : serialize(defaultValue);
    const [isOpen, updateOpen] = useState(false);
    const [resetVersion, setResetVersion] = useState(0);
    const formValueRef = useRef<HTMLInputElement>(null);
    const defaultValueRef = useRef(defaultValue);
    const revision = useRef(0);
    const opening = useRef(0);

    const setValue = useCallback((next: T | null) => {
        revision.current += 1;
        if (!controlled) {
            const field = formValueRef.current;
            if (field) field.value = next === null ? '' : serialize(next);
            setUncontrolledValue(next);
        }
        onChange?.(next);
    }, [controlled, onChange, serialize]);

    const setIsOpen = useCallback((open: boolean) => {
        if (open) opening.current += 1;
        updateOpen(open);
    }, []);

    // A visually hidden text input has separate current and default values.
    // The browser can therefore restore FormData synchronously during form.reset().
    useLayoutEffect(() => {
        defaultValueRef.current = defaultValue;
    }, [defaultValue]);

    useLayoutEffect(() => {
        const field = formValueRef.current;
        if (field && field.value !== serialized) field.value = serialized;
    }, [name, resetValue, serialized]);

    useLayoutEffect(() => {
        const input = inputRef.current;
        if (!input) return;
        const root = input.getRootNode();
        const timers = new Set<ReturnType<typeof setTimeout>>();

        const handleReset = (event: Event) => {
            if (event.target !== input.form) return;
            const resetRevision = revision.current;
            const resetOpening = opening.current;
            // Wait for the cancelable reset event and its default action to finish.
            const timer = setTimeout(() => {
                timers.delete(timer);
                if (event.defaultPrevented || event.target !== input.form || resetRevision !== revision.current) return;
                if (!controlled) setUncontrolledValue(defaultValueRef.current);
                if (resetOpening === opening.current) {
                    const {activeElement} = input.ownerDocument;
                    const popoverId = input.getAttribute('aria-controls');
                    if (activeElement && popoverId && input.ownerDocument.getElementById(popoverId)?.contains(activeElement)) {
                        input.focus();
                    }
                    updateOpen(false);
                }
                setResetVersion(version => version + 1);
            }, 0);
            timers.add(timer);
        };

        root.addEventListener('reset', handleReset, true);
        return () => {
            root.removeEventListener('reset', handleReset, true);
            timers.forEach(timer => clearTimeout(timer));
        };
    }, [controlled, inputRef]);

    return {
        value: committedValue, setValue, isOpen, setIsOpen, resetVersion, serialized,
        formField: {ref: formValueRef, defaultValue: resetValue},
    };
}
