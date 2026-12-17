import {type CSSProperties, type RefObject} from 'react';
import {createPortal} from 'react-dom';
import clsx from 'clsx';
import type {SelectOption} from './Select';
import {getVariantColor} from '../../utils/theme';
import {isSelectableOption, selectOptionLabel, type SelectModelOption} from './select-model';

type Option = SelectOption & SelectModelOption;

interface Props {
    open: boolean;
    listboxId: string;
    options: Option[];
    value?: string | number;
    focusedIndex: number;
    styles?: CSSProperties;
    portalHost?: HTMLElement;
    listboxRef: RefObject<HTMLUListElement | null>;
    onSelect: (option: Option) => void;
    onFocus: (index: number) => void;
}

export function SelectOptions({open, listboxId, options, value, focusedIndex, styles, portalHost, listboxRef, onSelect, onFocus}: Props) {
    if (!open || !portalHost) return null;
    return createPortal(<ul ref={listboxRef} id={listboxId} className="select-dropdown" role="listbox" style={styles}>
        {options.some(option => !option.isSpacer) ? options.map((option, index) => {
            if (option.isSpacer) return <li key={option.id} className="select-spacer" role="separator"/>;
            const selectable = isSelectableOption(option);
            const selected = option.value !== undefined && option.value === value;
            return <li key={option.id} id={`${listboxId}-option-${option.id}`} role="option" aria-selected={selected}
                aria-disabled={!selectable || undefined}
                className={clsx('select-option', option.variant && 'select-option-variant', selected && 'is-selected',
                    index === focusedIndex && 'is-focused', !selectable && 'is-disabled')}
                style={option.variant ? {'--select-option-color': getVariantColor(option.variant)} as CSSProperties : undefined}
                onClick={event => {event.stopPropagation(); onSelect(option);}}
                onMouseEnter={() => {if (selectable) onFocus(index);}}>
                {option.icon && <span className="select-icon select-icon-option" aria-hidden="true">{option.icon}</span>}
                <span>{selectOptionLabel(option)}</span>
            </li>;
        }) : <li className="select-option is-disabled" role="option" aria-disabled="true">No options found</li>}
    </ul>, portalHost);
}
