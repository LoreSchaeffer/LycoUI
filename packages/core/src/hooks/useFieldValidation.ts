import {useCallback, useMemo, useRef, useState} from 'react';
import {resolveFieldValidation, type FieldValidationMode} from '../interaction/field-validation';

type ValidatableField = HTMLInputElement | HTMLTextAreaElement;

export function useFieldValidation(mode: FieldValidationMode, customValidator?: (value: string) => string | null, explicitMessage?: string) {
    const [hasBlurred, setHasBlurred] = useState(false);
    const [hasEdited, setHasEdited] = useState(false);
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const [nativeValid, setNativeValid] = useState(true);
    const [nativeMessage, setNativeMessage] = useState('');
    const editedRef = useRef(false);
    const activeRef = useRef(false);

    const validate = useCallback((field: ValidatableField) => {
        const isNativeValid = field.validity.valid;
        const customMessage = isNativeValid ? customValidator?.(field.value) ?? '' : '';
        setNativeValid(isNativeValid && !customMessage);
        setNativeMessage(customMessage || field.validationMessage);
    }, [customValidator]);

    const handleEdit = useCallback((field: ValidatableField) => {
        editedRef.current = true;
        setHasEdited(true);
        if (mode === 'auto' && activeRef.current) {
            validate(field);
        }
    }, [mode, validate]);

    const handleBlur = useCallback((field: ValidatableField) => {
        if (!editedRef.current && !activeRef.current) return;
        activeRef.current = true;
        setHasBlurred(true);
        if (mode === 'auto') {
            validate(field);
        }
    }, [mode, validate]);

    const handleInvalid = useCallback((field: ValidatableField) => {
        if (mode !== 'auto') return;
        activeRef.current = true;
        setHasSubmitted(true);
        validate(field);
    }, [mode, validate]);

    const validation = useMemo(
        () => resolveFieldValidation({mode, hasBlurred, hasEdited, hasSubmitted, nativeValid, nativeMessage, explicitMessage}),
        [explicitMessage, hasBlurred, hasEdited, hasSubmitted, mode, nativeMessage, nativeValid],
    );

    return {hasBlurred, hasEdited, handleEdit, handleBlur, handleInvalid, validate, validation};
}
