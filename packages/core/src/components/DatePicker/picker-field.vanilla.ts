import {focusPickerContents} from './picker-popover-focus';
import type {PickerShell} from './PickerRenderer';

interface PickerFieldOptions {
    kind: 'date' | 'time' | 'datetime';
    normalize: (value: string) => string | null;
    render: (value: string) => void;
}

export interface PickerFieldBinding {
    refresh(): void;
    prepareOpen(): void;
    commit(value: string): void;
    destroy(): void;
}

export function bindPickerField(
    input: HTMLInputElement,
    shell: PickerShell,
    {kind, normalize, render}: PickerFieldOptions,
): PickerFieldBinding {
    const resetRoot = input.getRootNode();
    const doc = input.ownerDocument;
    const resetTimers = new Set<ReturnType<typeof setTimeout>>();
    const generatedChanges = new WeakSet<Event>();
    const errorMessage = 'Invalid value';
    let ownsError = false;
    let previousAria: string | null = null;
    let appliedAria: string | undefined;
    let renderedValue: string | undefined;
    let lastAppliedValue = input.value;
    let revision = 0;
    let opening = 0;

    const clearPickerError = (): void => {
        if (ownsError && (!input.willValidate || input.validationMessage === errorMessage)) {
            input.setCustomValidity('');
        }
        ownsError = false;
    };

    const setValidity = (valid: boolean): void => {
        if (valid) {
            clearPickerError();
        } else if (!input.validity.customError) {
            input.setCustomValidity(errorMessage);
            ownsError = true;
        }
        const currentAria = input.getAttribute('aria-invalid');
        if (currentAria !== appliedAria) previousAria = currentAria;
        appliedAria = String(!valid || (input.willValidate && !input.validity.valid));
        input.setAttribute('aria-invalid', appliedAria);
    };

    const restoreValidity = (): void => {
        clearPickerError();
        if (appliedAria !== undefined && input.getAttribute('aria-invalid') === appliedAria) {
            if (previousAria === null) input.removeAttribute('aria-invalid');
            else input.setAttribute('aria-invalid', previousAria);
        }
        appliedAria = undefined;
    };

    const renderValue = (value: string): void => {
        const focusInside = shell.popover.contains(doc.activeElement);
        renderedValue = value;
        render(value);
        if (focusInside && !shell.popover.hidden && !shell.popover.contains(doc.activeElement)) {
            focusPickerContents(shell.popover);
        }
    };
    const refresh = (): void => renderValue(input.value);

    const applyValue = (value: string): string | null => {
        const normalized = normalize(value);
        if (normalized !== null && normalized !== input.value) input.value = normalized;
        const valid = normalized !== null && !input.validity.badInput;
        setValidity(valid);
        lastAppliedValue = input.value;
        if (valid && lastAppliedValue !== renderedValue) refresh();
        return valid ? lastAppliedValue : null;
    };

    const emitPickerChange = (value: string): void => {
        const PickerEvent = input.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        input.dispatchEvent(new PickerEvent('lyco:picker-change', {
            bubbles: true,
            detail: {kind, value},
        }));
    };

    const onInput = (): void => {
        if (shell.popover.hidden || input.validity.badInput) return;
        // Keep the visible selection in sync before blur can dispatch change during a click.
        const value = normalize(input.value);
        if (value !== null && value !== renderedValue) renderValue(value);
    };

    const onChange = (event: Event): void => {
        if (generatedChanges.has(event)) return;
        revision += 1;
        const value = applyValue(input.value);
        if (value !== null) emitPickerChange(value);
    };

    const onReset = (event: Event): void => {
        if (event.target !== input.form) return;
        const resetRevision = revision;
        const resetOpening = opening;
        // The browser resets the fields after dispatching the cancelable reset event.
        const timer = setTimeout(() => {
            resetTimers.delete(timer);
            if (event.defaultPrevented || event.target !== input.form) return;
            if (resetRevision !== revision && input.value === lastAppliedValue) return;
            restoreValidity();
            if (resetOpening !== opening) return;
            if (!shell.popover.hidden) shell.close(shell.popover.contains(doc.activeElement));
            refresh();
        }, 0);
        resetTimers.add(timer);
    };

    input.addEventListener('input', onInput);
    input.addEventListener('change', onChange);
    resetRoot.addEventListener('reset', onReset, true);
    return {
        refresh,
        prepareOpen() {
            opening += 1;
            refresh();
        },
        commit(value) {
            revision += 1;
            const oldValue = input.value;
            const committed = applyValue(value);
            if (committed === null || committed === oldValue) return;
            const PickerEvent = input.ownerDocument.defaultView?.Event ?? Event;
            const change = new PickerEvent('change', {bubbles: true});
            generatedChanges.add(change);
            input.dispatchEvent(new PickerEvent('input', {bubbles: true, composed: true}));
            input.dispatchEvent(change);
            emitPickerChange(committed);
        },
        destroy() {
            input.removeEventListener('input', onInput);
            input.removeEventListener('change', onChange);
            resetRoot.removeEventListener('reset', onReset, true);
            for (const timer of resetTimers) clearTimeout(timer);
            resetTimers.clear();
            restoreValidity();
        },
    };
}
