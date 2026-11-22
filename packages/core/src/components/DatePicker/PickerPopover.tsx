import {type CSSProperties, type KeyboardEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import type React from 'react';
import {getPickerPopoverStyles, observePickerPopoverPosition} from './picker-popover-position';
import {focusPickerContents, isPickerTabBoundary} from './picker-popover-focus';

export interface PickerPopoverState {
    popoverRef: RefObject<HTMLDivElement | null>;
    popoverStyles: CSSProperties;
    focusContents: (afterRender?: boolean) => void;
    onPopoverKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

interface PickerPopoverOptions {
    compact?: boolean;
    inputRef?: RefObject<HTMLElement | null>;
    native?: boolean;
    minWidth?: number;
}

/** Owns the portal surface lifecycle shared by every picker. */
export function usePickerPopover(
    open: boolean,
    triggerRef: RefObject<HTMLElement | null>,
    onDismiss: () => void,
    {compact, inputRef, native, minWidth}: PickerPopoverOptions = {},
): PickerPopoverState {
    const popoverRef = useRef<HTMLDivElement>(null);
    const focusRequested = useRef(false);
    const [popoverStyles, setPopoverStyles] = useState<CSSProperties>({visibility: 'hidden'});
    const focusContents = useCallback((afterRender = false) => {
        const surface = popoverRef.current;
        if (!afterRender && surface) focusPickerContents(surface);
        else focusRequested.current = true;
    }, []);

    const updatePosition = useCallback(() => {
        if (!open || !triggerRef.current || !popoverRef.current) return;
        setPopoverStyles({...getPickerPopoverStyles(triggerRef.current, popoverRef.current, minWidth), visibility: 'visible'});
    }, [minWidth, open, triggerRef]);

    useLayoutEffect(() => {
        if (!open) {
            focusRequested.current = false;
            setPopoverStyles({visibility: 'hidden'});
            return;
        }
        if (compact) {
            setPopoverStyles({});
            return;
        }
        updatePosition();
        if (triggerRef.current) {
            return observePickerPopoverPosition(triggerRef.current.ownerDocument, updatePosition);
        }
    }, [compact, open, triggerRef, updatePosition]);

    useLayoutEffect(() => {
        if (!open || !native) return;
        const input = inputRef?.current;
        if (input && popoverRef.current?.contains(input.ownerDocument.activeElement)) input.focus();
        onDismiss();
    }, [inputRef, native, onDismiss, open]);

    useLayoutEffect(() => {
        if (!open || native || popoverStyles.visibility === 'hidden' || !focusRequested.current || !popoverRef.current) return;
        focusRequested.current = false;
        focusPickerContents(popoverRef.current);
    });

    useEffect(() => {
        if (!open) return;
        const doc = triggerRef.current?.ownerDocument ?? document;
        const onOutside = (event: Event) => {
            const target = event.target as Node;
            const surface = popoverRef.current;
            if (!triggerRef.current?.contains(target) && !surface?.contains(target)) onDismiss();
        };
        doc.addEventListener('mousedown', onOutside);
        if (inputRef) doc.addEventListener('focusin', onOutside);
        return () => {
            doc.removeEventListener('mousedown', onOutside);
            if (inputRef) doc.removeEventListener('focusin', onOutside);
        };
    }, [inputRef, onDismiss, open, triggerRef]);

    const onPopoverKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
        } else if (event.key === 'Tab' && isPickerTabBoundary(event.currentTarget, event.shiftKey)) {
            if (event.shiftKey) event.preventDefault();
        } else {
            return;
        }
        onDismiss();
        inputRef?.current?.focus();
    };

    return {popoverRef, popoverStyles, focusContents, onPopoverKeyDown};
}

export function PickerPopover({open, children}: {open: boolean; children: React.ReactNode}): React.ReactElement | null {
    return open ? <div className="picker-popover" role="dialog">{children}</div> : null;
}
