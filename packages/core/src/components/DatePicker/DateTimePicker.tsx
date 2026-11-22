import './DatePicker.scss';
import {type CSSProperties, forwardRef, type HTMLAttributes, type KeyboardEvent, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,} from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from '../../types/types.ts';
import {getContrastColor} from '../../utils/theme.ts';
import {usePickerMode} from './usePickerMode';
import Calendar from './Calendar.tsx';
import TimeInput from './TimeInput.tsx';
import {formatDateString, formatLocalDate} from './date-model';
import {formatTime} from './time-model';
import {parseDateTimeString} from './date-time-model';
import {usePickerPopover} from './PickerPopover.tsx';
import {usePickerField} from './usePickerField';
import {isPickerFocusShortcut} from './picker-popover-focus';

/**
 * Props for the DateTimePicker component.
 */
export interface DateTimePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
    /** The currently selected date and time (controlled). Pass `null` or `undefined` to clear. */
    value?: Date | null;
    /** Initial and reset value when used without a controlled value. */
    defaultValue?: Date | null;
    /** Callback fired when the user applies a date+time selection or clears the value. */
    onChange?: (date: Date | null) => void;
    /** Placeholder text displayed when no date is selected. */
    placeholder?: string;
    /** The semantic color variant applied to focus rings and active states. */
    variant?: FullVariant | 'default';
    /** The size of the picker trigger. Default: `'md'`. */
    size?: SizeVariant;
    /** If true, the picker is non-interactive. */
    disabled?: boolean;
    /** The earliest date the user may select. */
    minDate?: Date;
    /** The latest date the user may select. */
    maxDate?: Date;
    /**
     * Controls how the date portion is formatted in the trigger.
     * Maps to Intl.DateTimeFormat's dateStyle option ('short', 'medium', etc.)
     * OR accepts a custom formatting string using tokens: 'yyyy', 'MM', 'dd'.
     */
    dateFormat?: string;
    /**
     * A BCP 47 locale tag (e.g. 'en-US', 'de-DE').
     * When omitted the browser's locale is used.
     */
    locale?: string;
    /** If true, enables 12-hour format with AM/PM selection. */
    use12Hour?: boolean;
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

function formatLocalDateTime(date: Date): string {
    return `${formatLocalDate(date)}T${formatTime({hours: date.getHours(), minutes: date.getMinutes()})}`;
}

/**
 * A fully accessible date-and-time picker combining a calendar grid and
 * scrollable time columns in a single popover. Supports controlled usage
 * via `value` / `onChange`. Changes are committed when the user clicks "Apply".
 *
 * @example
 * ```tsx
 * const [dt, setDt] = useState<Date | null>(null);
 * <DateTimePicker value={dt} onChange={setDt} />
 * ```
 */
export const DateTimePicker = forwardRef<HTMLDivElement, DateTimePickerProps>(
    (pickerProps, ref) => {
        const {
            value: controlledValue,
            defaultValue = null,
            onChange,
            placeholder = 'Select date & time…',
            variant = 'primary',
            size = 'md',
            disabled = false,
            minDate,
            maxDate,
            dateFormat = 'medium',
            locale,
            use12Hour = false,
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
            defaultValue, onChange, inputRef, name, serialize: formatLocalDateTime,
        });
        const [mobileStep, setMobileStep] = useState<'date' | 'time'>('date');
        const [backFocused, setBackFocused] = useState(false);

        // Internal draft state — only committed via "Apply"
        const [draftDate, setDraftDate] = useState<Date | null>(value ?? null);
        const [draftHours, setDraftHours] = useState<number>(value?.getHours() ?? 0);
        const [draftMinutes, setDraftMinutes] = useState<number>(value?.getMinutes() ?? 0);
        const [viewDate, setViewDate] = useState<Date>(() => {
            const d = value ?? new Date();
            return new Date(d.getFullYear(), d.getMonth(), 1);
        });

        const [inputValue, setInputValue] = useState('');
        const [isInvalid, setIsInvalid] = useState(false);

        const containerRef = useRef<HTMLDivElement>(null);
        const {compact, native} = usePickerMode('datetime-local');
        const compactFallback = compact && !native;
        const {popoverRef, popoverStyles, focusContents, onPopoverKeyDown} = usePickerPopover(isOpen, containerRef, () => setIsOpen(false), {
            compact,
            inputRef,
            native,
        });

        useLayoutEffect(() => {
            if (!backFocused || (isOpen && (compactFallback || native))) return;
            if (isOpen) focusContents(true);
            setBackFocused(false);
        }, [backFocused, compactFallback, focusContents, isOpen, native]);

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

        const resolved12Hour = use12Hour ?? new Intl.DateTimeFormat(locale, {hour: 'numeric'}).resolvedOptions().hour12;
        const timeFormatter = useMemo(() => new Intl.DateTimeFormat(locale, {
            hour: 'numeric', minute: '2-digit', hour12: resolved12Hour,
        }), [locale, resolved12Hour]);

        const displayValue = useMemo(() => {
            if (!value) return '';
            const datePart = formatDateString(value, dateFormat, locale);
            const timePart = timeFormatter.format(value);
            return `${datePart} ${timePart}`;
        }, [value, locale, dateFormat, timeFormatter]);

        // Sync draft state and input state when controlled value changes externally
        useEffect(() => {
            setDraftDate(value ?? null);
            setDraftHours(value?.getHours() ?? 0);
            setDraftMinutes(value?.getMinutes() ?? 0);
            if (value) {
                setViewDate(new Date(value.getFullYear(), value.getMonth(), 1));
                setInputValue(displayValue);
                setIsInvalid(false);
            } else {
                setInputValue('');
                setIsInvalid(false);
            }
        }, [value, displayValue, resetVersion]);

        const handleSelectDate = useCallback((date: Date) => {
            setDraftDate(date);
            setViewDate(new Date(date.getFullYear(), date.getMonth(), 1));
        }, []);

        const handleTimeChange = useCallback((hours: number, minutes: number) => {
            setDraftHours(hours);
            setDraftMinutes(minutes);
        }, []);

        const handleApply = useCallback(() => {
            if (!draftDate) {
                setValue(null);
            } else {
                const committed = new Date(draftDate);
                committed.setHours(draftHours, draftMinutes, 0, 0);
                setValue(committed);
            }
            setIsOpen(false);
            inputRef.current?.focus();
        }, [draftDate, draftHours, draftMinutes, setValue]);

        const handleClear = useCallback(
            (e: React.MouseEvent) => {
                e.stopPropagation();
                setValue(null);
                setInputValue('');
                setIsInvalid(false);
                setIsOpen(false);
            },
            [setValue]
        );

        const handleNativeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value;
            if (!val) {
                setValue(null);
                return;
            }
            const parsed = new Date(val);
            if (!isNaN(parsed.getTime())) {
                setValue(parsed);
            }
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
                setDraftDate(null);
                setDraftHours(0);
                setDraftMinutes(0);
                setValue(null);
                return;
            }

            const parsed = parseDateTimeString(inputValue, dateFormat, locale, timeFormatter, value ?? undefined);
            if (parsed) {
                setIsInvalid(false);
                setDraftDate(parsed);
                setDraftHours(parsed.getHours());
                setDraftMinutes(parsed.getMinutes());
                setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
                setValue(parsed);
                return;
            }
            setIsInvalid(true);
            setInputValue(displayValue);
            setDraftDate(value ?? null);
            setDraftHours(value?.getHours() ?? 0);
            setDraftMinutes(value?.getMinutes() ?? 0);
        }, [dateFormat, displayValue, inputValue, locale, setValue, timeFormatter, value]);

        const handlePrevMonth = useCallback(() => {
            setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
        }, []);

        const handleNextMonth = useCallback(() => {
            setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
        }, []);

        const openPicker = useCallback(() => {
            if (isOpen) return;
            setDraftDate(value ?? null);
            setDraftHours(value?.getHours() ?? 0);
            setDraftMinutes(value?.getMinutes() ?? 0);
            if (value) setViewDate(new Date(value.getFullYear(), value.getMonth(), 1));
            setMobileStep('date');
            setIsOpen(true);
        }, [isOpen, value]);

        const handleTriggerKeyDown = useCallback(
            (e: KeyboardEvent<HTMLInputElement>) => {
                if (disabled) return;
                if (isPickerFocusShortcut(e, isOpen)) {
                    e.preventDefault();
                    openPicker();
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
            [disabled, focusContents, handleInputCommit, isOpen, openPicker]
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
                    'datepicker-datetime',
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
                        if (!native) openPicker();
                        inputRef.current?.focus();
                    }}
                >
                    {/* Calendar-clock icon */}
                    <span className="datepicker-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                            <polyline points="12 14 12 17 14 17"/>
                        </svg>
                    </span>

                    <input
                        ref={inputRef}
                        type={native ? "datetime-local" : "text"}
                        className="datepicker-input"
                        placeholder={placeholder}
                        value={native ? nativeValue : inputValue}
                        onChange={native ? handleNativeChange : handleInputChange}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!native && !disabled) openPicker();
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

                    {inputValue && (
                        <span
                            className="datepicker-clear"
                            role="button"
                            aria-label="Clear date and time"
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

                    <svg className="datepicker-chevron" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9"/>
                    </svg>
                </div>

                {isOpen && createPortal(
                    <div
                        ref={popoverRef}
                        id={popoverId}
                        className={clsx('datepicker-popover', 'datepicker-popover-datetime')}
                        role="dialog"
                        aria-label="Date and time picker"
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
                        <div className="datepicker-datetime-body">
                            {(!compactFallback || mobileStep === 'date') && (
                                <div className="datepicker-calendar-section" onFocusCapture={() => {
                                    if (!compactFallback) setMobileStep('date');
                                }}>
                                    <Calendar
                                        viewDate={viewDate}
                                        selectedDate={draftDate}
                                        minDate={minDate}
                                        maxDate={maxDate}
                                        colorBase={colorBase}
                                        onSelectDate={handleSelectDate}
                                        onPrevMonth={handlePrevMonth}
                                        onNextMonth={handleNextMonth}
                                    />
                                </div>
                            )}
                            
                            {!compactFallback && <div className="datepicker-vertical-divider" role="separator"/>}
                            
                            {(!compactFallback || mobileStep === 'time') && (
                                <div className="datepicker-time-section" onFocusCapture={() => {
                                    if (!compactFallback) setMobileStep('time');
                                }}>
                                    <TimeInput
                                        hours={draftHours}
                                        minutes={draftMinutes}
                                        colorBase={colorBase}
                                        onChange={handleTimeChange}
                                        use12Hour={resolved12Hour}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="datepicker-datetime-footer">
                            {((compactFallback && mobileStep === 'time') || backFocused) && (
                                <button
                                    type="button"
                                    className="datepicker-btn datepicker-btn-secondary"
                                    onFocus={() => setBackFocused(true)}
                                    onBlur={() => setBackFocused(false)}
                                    onClick={() => {
                                        setMobileStep('date');
                                        focusContents(true);
                                    }}
                                >
                                    Back
                                </button>
                            )}
                            <button
                                type="button"
                                className="datepicker-btn datepicker-btn-primary"
                                onClick={compactFallback && mobileStep === 'date' ? () => {
                                    setMobileStep('time');
                                    focusContents(true);
                                } : handleApply}
                            >
                                {compactFallback && mobileStep === 'date' ? 'Next' : 'Apply'}
                            </button>
                        </div>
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

DateTimePicker.displayName = 'DateTimePicker';



