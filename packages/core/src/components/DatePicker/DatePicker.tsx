import './DatePicker.scss';
import {type CSSProperties, forwardRef, type HTMLAttributes, type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState,} from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from '../../types/types.ts';
import {getContrastColor} from '../../utils/theme.ts';
import {usePickerMode} from './usePickerMode';
import Calendar from './Calendar.tsx';
import {formatDateString, formatLocalDate, parseDateString, parseLocalDate} from './date-model';
import {usePickerPopover} from './PickerPopover.tsx';
import {usePickerField} from './usePickerField';
import {isPickerFocusShortcut} from './picker-popover-focus';
export {formatDateString, parseDateString} from './date-model';

/**
 * Props for the DatePicker component.
 */
export interface DatePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
    /** The currently selected date (controlled). Pass `null` or `undefined` to clear. */
    value?: Date | null;
    /** Initial and reset value when used without a controlled value. */
    defaultValue?: Date | null;
    /** Callback fired when the user selects or clears a date. */
    onChange?: (date: Date | null) => void;
    /** Placeholder text displayed when no date is selected. */
    placeholder?: string;
    /** The semantic color variant applied to focus rings and active states. */
    variant?: FullVariant | 'default';
    /** The size of the date picker trigger. Default: `'md'`. */
    size?: SizeVariant;
    /** If true, the picker is non-interactive. */
    disabled?: boolean;
    /** The earliest date the user may select. */
    minDate?: Date;
    /** The latest date the user may select. */
    maxDate?: Date;
    /**
     * Maps to Intl.DateTimeFormat's dateStyle option ('short', 'medium', etc.)
     * OR accepts a custom formatting string using tokens: 'yyyy', 'MM', 'dd'.
     * Example: 'yyyy-MM-dd' or 'dd/MM/yyyy'.
     */
    dateFormat?: string;
    /**
     * A BCP 47 locale tag (e.g. `'en-US'`, `'de-DE'`).
     * When omitted the browser's locale is used.
     */
    locale?: string;
    /** Name of the field submitting the committed value. */
    name?: string;
    /** ID of the associated form, when the picker is outside it. */
    form?: string;
    /** Controls validation behavior. */
    validation?: 'disabled' | 'auto' | 'valid' | 'invalid';
    /** Custom validation function. Returns null if valid, or an error message string. */
    validationFn?: (value: Date | null) => string | null;
    /** Custom message displayed below the input. Overrides auto-generated messages. */
    validationMessage?: string;
}


/**
 * A fully accessible date picker component with a popover calendar, keyboard navigation,
 * and locale-aware date formatting. Supports controlled usage via `value` / `onChange`.
 *
 * @example
 * ```tsx
 * const [date, setDate] = useState<Date | null>(null);
 * <DatePicker value={date} onChange={setDate} />
 * ```
 */
export const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
    (pickerProps, ref) => {
        const {
            value: controlledValue,
            defaultValue = null,
            onChange,
            placeholder = 'Select date…',
            variant = 'primary',
            size = 'md',
            disabled = false,
            minDate,
            maxDate,
            dateFormat = 'medium',
            locale,
            name,
            form,
            validation = 'disabled',
            validationFn,
            validationMessage,
            className,
            id,
            style,
            ...props
        } = pickerProps;

        const generatedId = useId();
        const pickerId = id ?? generatedId;
        const popoverId = `${pickerId}-popover`;

        const inputRef = useRef<HTMLInputElement>(null);
        const {value, setValue, isOpen, setIsOpen, resetVersion, serialized: nativeValue, formField} = usePickerField({
            value: 'value' in pickerProps ? controlledValue ?? null : undefined,
            defaultValue, onChange, inputRef, name, serialize: formatLocalDate,
        });
        const [viewDate, setViewDate] = useState<Date>(() => value ?? new Date());

        const [inputValue, setInputValue] = useState('');
        const [isInvalid, setIsInvalid] = useState(false);

        const containerRef = useRef<HTMLDivElement>(null);
        const {compact, native} = usePickerMode('date');
        const {popoverRef, popoverStyles, focusContents, onPopoverKeyDown} = usePickerPopover(isOpen, containerRef, () => setIsOpen(false), {
            compact,
            inputRef,
            native,
        });

        const mergedRef = useCallback(
            (node: HTMLDivElement | null) => {
                (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
            },
            [ref]
        );

        const isColored = variant !== 'default';
        
        const autoMessage = validation === 'auto' && validationFn ? validationFn(value ?? null) : null;
        const finalMessage = validationMessage || autoMessage;
        const isComponentInvalid = isInvalid || validation === 'invalid' || (validation === 'auto' && autoMessage !== null);

        // Format the display string
        const displayValue = useMemo(() => {
            if (!value) return '';
            return formatDateString(value, dateFormat, locale);
        }, [value, locale, dateFormat]);

        // Sync viewDate and input state when value changes externally
        useEffect(() => {
            if (value) {
                setViewDate(new Date(value.getFullYear(), value.getMonth(), 1));
                setInputValue(displayValue);
                setIsInvalid(false);
            } else {
                setInputValue('');
                setIsInvalid(false);
            }
        }, [value, displayValue, resetVersion]);

        const handleSelectDate = useCallback(
            (date: Date) => {
                setValue(date);
                setIsOpen(false);
                inputRef.current?.focus();
            },
            [setValue]
        );

        const handleClear = useCallback(
            (e: React.MouseEvent) => {
                e.stopPropagation();
                setValue(null);
                setInputValue('');
                setIsInvalid(false);
            },
            [setValue]
        );

        const handleNativeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value;
            if (!val) {
                setValue(null);
                return;
            }
            const date = parseLocalDate(val);
            if (date) setValue(date);
        }, [setValue]);

        const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value;
            setInputValue(val);
            setIsInvalid(false);
        }, []);

        const handleInputCommit = useCallback(() => {
            if (inputValue === displayValue) return;
            if (!inputValue) {
                setIsInvalid(false);
                setValue(null);
                return;
            }

            const parsed = parseDateString(inputValue, dateFormat, locale, value ?? undefined);
            if (parsed) {
                setIsInvalid(false);
                setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
                setValue(parsed);
            } else {
                setIsInvalid(true);
                setInputValue(displayValue);
            }
        }, [dateFormat, displayValue, inputValue, locale, setValue, value]);

        const handlePrevMonth = useCallback(() => {
            setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
        }, []);

        const handleNextMonth = useCallback(() => {
            setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
        }, []);

        const handleTriggerKeyDown = useCallback(
            (e: KeyboardEvent<HTMLInputElement>) => {
                if (disabled) return;
                if (isPickerFocusShortcut(e, isOpen)) {
                    e.preventDefault();
                    setIsOpen(true);
                    focusContents();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    handleInputCommit();
                    setIsOpen(false);
                } else if (e.key === 'Escape' && isOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsOpen(false);
                } else if (e.key === 'Tab') {
                    setIsOpen(false);
                }
            },
            [disabled, focusContents, handleInputCommit, isOpen]
        );

        const colorBase = isColored
            ? `var(--${variant}-500, var(--color-${variant}))`
            : 'var(--color-primary)';
        const colorContrast = getContrastColor(variant !== 'default' ? variant : undefined);

        const inlineStyle: CSSProperties = {
            ...(isColored
                ? {
                    '--datepicker-color-base': colorBase,
                    '--datepicker-color-contrast': colorContrast,
                }
                : {}),
            ...style,
        } as CSSProperties;

        return (
            <div
                ref={mergedRef}
                id={pickerId}
                className={clsx(
                    'datepicker',
                    size !== 'md' && `datepicker-${size}`,
                    disabled && 'is-disabled',
                    isComponentInvalid && 'is-invalid',
                    isOpen && !native && 'is-open',
                    className
                )}
                style={inlineStyle}
                {...props}
            >
                {name != null && <input type="text" hidden readOnly name={name} form={form} disabled={disabled} {...formField}/>}
                <div
                    className={clsx('datepicker-trigger', native && 'is-native')}
                    onClick={(e) => {
                        e.stopPropagation(); // CRITICAL: Prevent bubbling to document
                        if (disabled) return;
                        if (!native && !isOpen) setIsOpen(true);
                        inputRef.current?.focus();
                    }}
                >
                    {/* Calendar icon */}
                    <span className="datepicker-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                    </span>

                    <input
                        ref={inputRef}
                        type={native ? "date" : "text"}
                        className="datepicker-input"
                        placeholder={placeholder}
                        value={native ? nativeValue : inputValue}
                        onChange={native ? handleNativeChange : handleInputChange}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!native && !disabled && !isOpen) setIsOpen(true);
                        }}
                        onKeyDown={native ? undefined : handleTriggerKeyDown}
                        onBlur={native ? undefined : (event) => {
                            if (!popoverRef.current?.contains(event.relatedTarget)) handleInputCommit();
                        }}
                        disabled={disabled}
                        aria-haspopup={native ? undefined : "dialog"}
                        aria-expanded={native ? undefined : isOpen}
                        aria-controls={native ? undefined : popoverId}
                        form={form}
                        aria-invalid={isComponentInvalid}
                    />

                    {/* Clear button */}
                    {inputValue && (
                        <span
                            className="datepicker-clear"
                            role="button"
                            aria-label="Clear date"
                            tabIndex={disabled ? -1 : 0}
                            onClick={handleClear}
                            onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') handleClear(e as unknown as React.MouseEvent);
                            }}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"/>
                                <line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                        </span>
                    )}

                    {/* Chevron */}
                    <svg className="datepicker-chevron" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9"/>
                    </svg>
                </div>

                {isOpen && createPortal(
                    <div
                        ref={popoverRef}
                        id={popoverId}
                        className="datepicker-popover"
                        role="dialog"
                        aria-label="Date picker calendar"
                        tabIndex={-1}
                        onKeyDown={onPopoverKeyDown}
                        style={{
                            ...popoverStyles,
                            ...(isColored ? {
                                '--datepicker-color-base': colorBase,
                                '--datepicker-color-contrast': colorContrast,
                            } as CSSProperties : {}),
                        }}
                    >
                        <Calendar
                            viewDate={viewDate}
                            selectedDate={value ?? null}
                            minDate={minDate}
                            maxDate={maxDate}
                            colorBase={colorBase}
                            onSelectDate={handleSelectDate}
                            onPrevMonth={handlePrevMonth}
                            onNextMonth={handleNextMonth}
                        />
                    </div>,
                    document.body
                )}

                {isComponentInvalid && finalMessage && (
                    <div className="input-message input-message-invalid" role="alert">
                        {finalMessage}
                    </div>
                )}
            </div>
        );
    }
);

DatePicker.displayName = 'DatePicker';



