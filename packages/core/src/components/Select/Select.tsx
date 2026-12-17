import './Select.scss';
import {
    type AriaAttributes, type ChangeEvent, type CSSProperties, forwardRef, type HTMLAttributes, type KeyboardEvent,
    type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
} from 'react';
import type {FullVariant, SizeVariant} from '../../types/types';
import {getVariantColor} from '../../utils/theme';
import {SelectRenderer} from './SelectRenderer';
import {filterSelectOptions, findSelectableOption, isSelectableOption, resolveSelectDraft, selectOptionLabel} from './select-model';
import {useSelectState} from './useSelectState';
import {createDismissableLayer} from '../../interaction/dismissable-layer';
import {floatingPortalHost, watchFloatingPosition} from '../../interaction/floating-position';

export interface SelectOption {
    label?: string;
    value?: string | number;
    icon?: ReactNode;
    disabled?: boolean;
    isSpacer?: boolean;
    variant?: FullVariant;
}

export interface SelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'value'> {
    options: SelectOption[];
    value?: string | number;
    onChange?: (value: string | number) => void;
    placeholder?: string;
    icon?: ReactNode;
    variant?: FullVariant | 'default';
    size?: SizeVariant;
    disabled?: boolean;
    searchable?: boolean;
    allowCustomValues?: boolean;
    validate?: (value: string) => string | null;
}

export const Select = forwardRef<HTMLDivElement, SelectProps>(({
    options, value, onChange, placeholder = 'Select an option...', icon, variant = 'primary', size = 'md',
    disabled = false, searchable = false, allowCustomValues = false, validate, className, id, tabIndex, title,
    style, ...props
}, ref) => {
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const dropdownId = `${controlId}-listbox`;
    const errorId = `${controlId}-error`;
    const [isOpen, setIsOpen] = useState(false);
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [draft, setDraft] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const listboxRef = useRef<HTMLUListElement>(null);
    const {allOptions, visibleOptions} = useSelectState(options, draft ?? '', searchable, isOpen);
    const selected = allOptions.find(option => option.value !== undefined && option.value === value && !option.isSpacer);
    const selectedText = selected ? selectOptionLabel(selected) : allowCustomValues ? String(value ?? '') : '';
    const candidate = visibleOptions[focusedIndex];
    const activeOption = isSelectableOption(candidate) ? candidate : undefined;

    const controlAria: AriaAttributes = Object.fromEntries(Object.entries(props).filter(([name]) => name.startsWith('aria-')));
    const rootProps = Object.fromEntries(Object.entries(props).filter(([name]) => !name.startsWith('aria-')));
    const describedBy = [controlAria['aria-describedby'], error ? errorId : undefined].filter(Boolean).join(' ');

    useLayoutEffect(() => {
        if (!isOpen || !containerRef.current || !listboxRef.current) return;
        return watchFloatingPosition(listboxRef.current, containerRef.current, {
            placement: 'bottom', align: 'start', gap: 8, matchAnchorWidth: true, maxHeight: 250,
        });
    }, [isOpen]);

    useLayoutEffect(() => {
        if (!isOpen || !activeOption) return;
        listboxRef.current?.children[focusedIndex]?.scrollIntoView?.({block: 'nearest'});
    }, [activeOption, focusedIndex, isOpen]);

    const mergedRef = useCallback((node: HTMLDivElement | null) => {
        containerRef.current = node;
        if (typeof ref === 'function') return ref(node);
        if (ref) ref.current = node;
    }, [ref]);

    const close = useCallback(() => {
        setIsOpen(false);
        setFocusedIndex(-1);
    }, []);
    const clearDraft = useCallback(() => {
        setDraft(null);
        setError(null);
    }, []);
    const select = (option: (typeof allOptions)[number]) => {
        if (disabled || !isSelectableOption(option)) return;
        if (value !== option.value) onChange?.(option.value);
        clearDraft();
        close();
    };
    const commitDraft = useCallback(() => {
        if (draft === null || draft === selectedText) {
            clearDraft();
            return true;
        }
        const result = resolveSelectDraft(allOptions, draft, allowCustomValues, validate);
        if (result && 'error' in result) {
            setError(result.error);
            return false;
        }
        if (result) {
            const next = 'option' in result ? result.option.value : result.value;
            if (next !== undefined && next !== value) onChange?.(next);
        }
        clearDraft();
        return true;
    }, [allOptions, allowCustomValues, clearDraft, draft, onChange, selectedText, validate, value]);
    const finishEditing = useCallback(() => {
        if (searchable) commitDraft();
        close();
    }, [close, commitDraft, searchable]);

    useEffect(() => {
        if (isOpen && disabled) {
            clearDraft();
            close();
        }
    }, [clearDraft, close, disabled, isOpen]);

    useEffect(() => {
        const container = containerRef.current;
        if (!isOpen || !container) return;
        return createDismissableLayer({
            owner: container.ownerDocument,
            contains: target => container.contains(target) || Boolean(listboxRef.current?.contains(target)),
            onDismiss: reason => {
                if (reason === 'escape') {
                    clearDraft();
                    close();
                } else finishEditing();
            },
        });
    }, [clearDraft, close, finishEditing, isOpen]);

    const open = (direction: 1 | -1 = 1) => {
        if (disabled || isOpen) return;
        const openingOptions = searchable && draft !== null ? filterSelectOptions(allOptions, draft) : allOptions;
        const selectedIndex = openingOptions.findIndex(option => option.id === selected?.id);
        setFocusedIndex(findSelectableOption(openingOptions, selectedIndex, direction, true));
        setIsOpen(true);
    };
    const focusControl = () => containerRef.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus();
    const toggle = () => {
        if (disabled) return;
        focusControl();
        if (isOpen) finishEditing();
        else open();
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (disabled || event.nativeEvent.isComposing) return;
        switch (event.key) {
            case 'Enter':
            case ' ':
                if (event.key === ' ' && searchable) return;
                event.preventDefault();
                if (!isOpen) open();
                else if (activeOption) select(activeOption);
                else if (searchable && allowCustomValues && commitDraft()) close();
                break;
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                const direction = event.key === 'ArrowDown' ? 1 : -1;
                if (!isOpen) open(direction);
                else setFocusedIndex(findSelectableOption(visibleOptions, activeOption ? focusedIndex : -1, direction));
                break;
            }
            case 'Escape':
                if (!isOpen && draft === null) return;
                event.preventDefault();
                clearDraft();
                close();
                break;
            case 'Tab':
                if (isOpen) finishEditing();
                break;
        }
    };
    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const next = event.target.value;
        setDraft(next);
        setError(null);
        setFocusedIndex(findSelectableOption(filterSelectOptions(allOptions, next), -1, 1));
        setIsOpen(true);
    };

    return <SelectRenderer
        rootRef={mergedRef} rootProps={rootProps} className={className}
        style={variant !== 'default' ? {'--select-color-base': getVariantColor(variant), ...style} as CSSProperties : style}
        options={visibleOptions} selected={selected} value={value} placeholder={placeholder} icon={icon}
        size={size} disabled={disabled} searchable={searchable} open={isOpen} error={error} errorId={errorId}
        dropdownId={dropdownId} focusedIndex={activeOption ? focusedIndex : -1} inputValue={draft ?? selectedText}
        dropdownStyles={variant !== 'default' ? {'--select-color-base': getVariantColor(variant)} as CSSProperties : undefined}
        portalHost={isOpen && containerRef.current ? floatingPortalHost(containerRef.current) : undefined} listboxRef={listboxRef}
        controlProps={{
            ...controlAria,
            id: controlId,
            title,
            tabIndex,
            'aria-describedby': describedBy || undefined,
            'aria-invalid': error ? true : controlAria['aria-invalid'],
        }}
        onToggle={toggle} onInputClick={() => {focusControl(); open();}} onKeyDown={handleKeyDown}
        onInputChange={handleInputChange} onSelect={select} onFocus={setFocusedIndex}
    />;
});
Select.displayName = 'Select';
