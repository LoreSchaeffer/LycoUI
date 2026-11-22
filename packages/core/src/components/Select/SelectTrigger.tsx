import {type AriaAttributes, type ChangeEvent, type KeyboardEvent, type ReactNode} from 'react';
import clsx from 'clsx';
import {SELECT_CHEVRON_POINTS, selectOptionLabel, type SelectModelOption} from './select-model';
import type {SelectOption} from './Select';

export interface SelectControlProps extends AriaAttributes {
    id: string;
    title?: string;
    tabIndex?: number;
}

interface Props {
    selected?: SelectOption & SelectModelOption;
    icon?: ReactNode;
    searchable: boolean;
    disabled: boolean;
    open: boolean;
    placeholder: string;
    value: string;
    controlProps: SelectControlProps;
    listboxId: string;
    activeId?: string;
    onToggle: () => void;
    onInputClick: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

export function SelectTrigger({
    selected, icon, searchable, disabled, open, placeholder, value, controlProps,
    listboxId, activeId, onToggle, onInputClick, onKeyDown, onInputChange,
}: Props) {
    const combobox = {
        ...controlProps,
        role: 'combobox',
        'aria-haspopup': 'listbox' as const,
        'aria-expanded': open,
        'aria-controls': open ? listboxId : undefined,
        'aria-activedescendant': activeId,
        'aria-disabled': disabled || controlProps['aria-disabled'],
        onKeyDown,
        disabled,
    };
    const currentIcon = selected?.icon || icon;
    const leadingIcon = currentIcon && <span className="select-icon select-icon-start" aria-hidden="true">{currentIcon}</span>;
    const chevron = <svg className="select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points={SELECT_CHEVRON_POINTS}/>
    </svg>;

    if (searchable) return <div className="select-trigger" onClick={onInputClick}>
        <span className="select-content">
            {leadingIcon}
            <input {...combobox} type="text" className="select-input" value={value} onChange={onInputChange}
                placeholder={placeholder} autoComplete="off" aria-autocomplete="list"/>
        </span>
        <button type="button" className="select-chevron-btn" onClick={event => {event.stopPropagation(); onToggle();}}
            disabled={disabled} tabIndex={-1} aria-label="Toggle dropdown">{chevron}</button>
    </div>;

    return <button {...combobox} type="button" className="select-trigger" onClick={onToggle}>
        <span className="select-content">
            {leadingIcon}
            <span className={clsx('select-value', !selected && 'select-placeholder')}>{selected ? selectOptionLabel(selected) : placeholder}</span>
        </span>
        <span className="select-chevron-btn" aria-hidden="true">{chevron}</span>
    </button>;
}
