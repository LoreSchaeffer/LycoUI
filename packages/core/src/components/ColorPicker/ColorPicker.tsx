import './ColorPicker.scss';
import {type HTMLAttributes, type MouseEvent, useCallback, useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useControllableState} from '../../hooks/useControllableState';
import {usePickerPopover} from '../DatePicker/PickerPopover';
import {defaultColor, normalizeColor, normalizeSwatches, supportsNativeColor} from './color-model';

export interface ColorPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    swatches?: string[];
    disabled?: boolean;
    compact?: boolean;
}
export function ColorPicker({value, defaultValue = defaultColor, onChange, swatches, disabled = false, compact = false, className, onClick, ...props}: ColorPickerProps) {
    const isControlled = value !== undefined;
    const [color, setColor] = useControllableState({
        value: isControlled ? normalizeColor(value) ?? defaultColor : undefined,
        defaultValue: normalizeColor(defaultValue) ?? defaultColor,
        onChange,
    });
    const [draft, setDraft] = useState(color);
    const [open, setOpen] = useState(false);
    const [nativeSupported, setNativeSupported] = useState(true);
    const editorRef = useRef<HTMLInputElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const popoverId = 'lyco-color-picker-' + useId().replace(/:/g, '');
    const palette = normalizeSwatches(swatches);
    const hasDialog = palette.length > 0 || (compact && !nativeSupported);
    const {popoverRef, popoverStyles, focusContents, onPopoverKeyDown} = usePickerPopover(
        hasDialog && open && !disabled, rootRef, () => setOpen(false), {inputRef: buttonRef, minWidth: 0},
    );

    useEffect(() => {
        const doc = rootRef.current?.ownerDocument;
        if (doc) setNativeSupported(supportsNativeColor(doc));
    }, []);
    useEffect(() => setDraft(color), [color]);
    useEffect(() => {
        if (disabled || !hasDialog) setOpen(false);
    }, [disabled, hasDialog]);
    useEffect(() => {
        const button = buttonRef.current;
        if (!open || !button) return;
        const Observer = button.ownerDocument.defaultView?.MutationObserver;
        if (!Observer) return;
        const observer = new Observer(() => {
            if (button.matches(':disabled')) setOpen(false);
        });
        for (let parent = button.parentElement; parent; parent = parent.parentElement) {
            if (parent.localName === 'fieldset') observer.observe(parent, {attributes: true, attributeFilter: ['disabled']});
        }
        return () => observer.disconnect();
    }, [open]);

    const commit = useCallback(() => {
        const input = editorRef.current;
        if (!input || input.matches(':disabled') || buttonRef.current?.matches(':disabled')) return;
        const next = normalizeColor(input.value);
        const displayed = !isControlled && next ? next : color;
        input.value = displayed;
        setDraft(displayed);
        if (next && next !== color) setColor(next);
    }, [color, isControlled, setColor]);

    // A native blur listener also covers value changes made outside React.
    useEffect(() => {
        const input = editorRef.current;
        if (!input) return;
        input.addEventListener('blur', commit);
        return () => input.removeEventListener('blur', commit);
    }, [commit, compact, nativeSupported, open]);

    const selectColor = (next: string) => {
        const normalized = normalizeColor(next);
        if (!normalized || disabled || buttonRef.current?.matches(':disabled')) return;
        setDraft(isControlled ? color : normalized);
        if (normalized !== color) setColor(normalized);
    };

    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || disabled || !buttonRef.current?.contains(event.target as Node)) return;
        if (!open) focusContents(true);
        setOpen(!open);
    };

    const label = props['aria-label'] ?? 'Choose color';
    const labelledBy = props['aria-labelledby'];
    const preview = <span className="color-picker-preview" style={{backgroundColor: color}} aria-hidden="true"/>;
    const editor = <input
        ref={editorRef}
        className="color-picker-input"
        aria-label="Color value"
        value={draft}
        disabled={disabled}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            commit();
        }}
    />;

    return (
        <div {...props} className={['color-picker', compact && 'is-compact', disabled && 'is-disabled', className].filter(Boolean).join(' ')} ref={rootRef} onClick={handleClick}>
            {!hasDialog && nativeSupported ? (
                <span className="color-picker-native-slot">
                    {preview}
                    <input type="color" className="color-picker-native-trigger" aria-label={label} aria-labelledby={labelledBy}
                           value={color} disabled={disabled} onChange={event => selectColor(event.target.value)}/>
                </span>
            ) : !compact && preview}
            {!compact && editor}
            {hasDialog && <button type="button" className="color-picker-trigger" ref={buttonRef} aria-label={label} aria-labelledby={labelledBy}
                                  aria-haspopup="dialog" aria-expanded={open && !disabled} aria-controls={popoverId} disabled={disabled}>
                {compact ? preview : <svg className="color-picker-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>}
            </button>}
            {hasDialog && open && !disabled && createPortal(
                <div className="color-picker-dropdown" id={popoverId} ref={popoverRef} role="dialog" aria-label={label}
                     aria-labelledby={labelledBy} tabIndex={-1} style={popoverStyles} onKeyDown={onPopoverKeyDown}
                     onClick={event => event.stopPropagation()}>
                    {palette.length > 0 && <div className="color-picker-swatches">
                        {palette.map(swatch => <button key={swatch} type="button" className="color-picker-swatch" data-color={swatch}
                            aria-label={'Select ' + swatch} aria-pressed={swatch === color} style={{backgroundColor: swatch}} onClick={() => {
                                selectColor(swatch);
                                setOpen(false);
                                buttonRef.current?.focus();
                            }}/>)}
                    </div>}
                    {nativeSupported
                        ? <input type="color" className="color-picker-native" aria-label="Custom color" value={color}
                                 onChange={event => selectColor(event.target.value)}/>
                        : compact && editor}
                </div>, rootRef.current?.closest('dialog') ?? rootRef.current?.ownerDocument.body ?? document.body,
            )}
        </div>
    );
}
