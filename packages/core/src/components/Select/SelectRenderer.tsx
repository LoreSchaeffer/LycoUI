import {type ChangeEvent, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type Ref, type RefObject, type ReactNode} from 'react';
import clsx from 'clsx';
import type {SelectOption} from './Select';
import {SelectOptions} from './SelectOptions';
import {SelectTrigger, type SelectControlProps} from './SelectTrigger';
import type {SelectModelOption} from './select-model';

type Option = SelectOption & SelectModelOption;

interface Props {
    rootRef: Ref<HTMLDivElement>;
    rootProps: HTMLAttributes<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
    options: Option[];
    selected?: Option;
    value?: string | number;
    placeholder: string;
    icon?: ReactNode;
    size: string;
    disabled: boolean;
    searchable: boolean;
    open: boolean;
    error: string | null;
    errorId: string;
    dropdownId: string;
    focusedIndex: number;
    inputValue: string;
    dropdownStyles?: CSSProperties;
    portalHost?: HTMLElement;
    listboxRef: RefObject<HTMLUListElement | null>;
    controlProps: SelectControlProps;
    onToggle: () => void;
    onInputClick: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
    onSelect: (option: Option) => void;
    onFocus: (index: number) => void;
}

export function SelectRenderer({
    rootRef, rootProps, className, style, options, selected, value, placeholder, icon, size, disabled, searchable,
    open, error, errorId, dropdownId, focusedIndex, inputValue, dropdownStyles, portalHost, listboxRef, controlProps, onToggle,
    onInputClick, onKeyDown, onInputChange, onSelect, onFocus,
}: Props) {
    const active = open ? options[focusedIndex] : undefined;
    return <div {...rootProps} ref={rootRef} className={clsx('select', size !== 'md' && `select-${size}`,
        disabled && 'is-disabled', open && 'is-open', error && 'is-error', className)} style={style}>
        <SelectTrigger selected={selected} icon={icon} searchable={searchable} disabled={disabled} open={open}
            placeholder={placeholder} value={inputValue} controlProps={controlProps} listboxId={dropdownId}
            activeId={active ? `${dropdownId}-option-${active.id}` : undefined} onToggle={onToggle}
            onInputClick={onInputClick} onKeyDown={onKeyDown} onInputChange={onInputChange}/>
        <SelectOptions open={open} listboxId={dropdownId} options={options} value={value} focusedIndex={focusedIndex}
            styles={dropdownStyles} portalHost={portalHost} listboxRef={listboxRef} onSelect={onSelect} onFocus={onFocus}/>
        {error && <div className="select-error-message" id={errorId} role="alert">{error}</div>}
    </div>;
}
