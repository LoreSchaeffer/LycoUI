import './DatePicker.scss';
import {type CSSProperties, forwardRef, type HTMLAttributes, type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState,} from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from '../../types/types.ts';
import {getContrastColor} from '../../utils/theme.ts';
import {usePickerMode} from './usePickerMode';
import TimeInput from './TimeInput.tsx';
import {formatTime, parseTime} from './time-model';
import {usePickerPopover} from './PickerPopover.tsx';
import {usePickerField} from './usePickerField';
import {isPickerFocusShortcut} from './picker-popover-focus';

/** Represents a selected time value. */
/**
 * TimeValue.
 */
export interface TimeValue {
    /** The hour component (0–23). */
    hours: number;
    /** The minute component (0–59). */
    minutes: number;
}

/**
 * Props for the TimePicker component.
 */
export interface TimePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
    /** The currently selected time (controlled). Pass `null` or `undefined` to clear. */
    value?: TimeValue | null;
    /** Initial and reset value when used without a controlled value. */
    defaultValue?: TimeValue | null;
    /** Callback fired when the user selects or clears a time. */
    onChange?: (time: TimeValue | null) => void;
    /** Placeholder text displayed when no time is selected. */
    placeholder?: string;
    /** The semantic color variant applied to focus rings and active states. */
    variant?: FullVariant | 'default';
    /** The size of the time picker trigger. Default: `'md'`. */
    size?: SizeVariant;
    /** If true, the picker is non-interactive. */
    disabled?: boolean;
    /** If true, enables 12-hour format with AM/PM selection. */
    use12Hour?: boolean;
    /** A BCP 47 locale tag (e.g. 'en-US'). When omitted the browser's locale is used. */
    locale?: string;
    /** Name of the field submitting the committed value. */
    name?: string;
    /** ID of the associated form, when the picker is outside it. */
    form?: string;
    /** Controls validation behavior. */
    validation?: 'disabled' | 'auto' | 'valid' | 'invalid';
    /** Custom validation function. Returns null if valid, or an error message string. */
    validationFn?: (value: TimeValue | null) => string | null;
    /** Custom message displayed below the input. Overrides auto-generated messages. */
    validationMessage?: string;
}

/**
 * A fully accessible time picker component with a scrollable hours/minutes popover.
 * Supports controlled usage via `value` / `onChange`.
 *
 * @example
 * ```tsx
 * const [time, setTime] = useState<TimeValue | null>(null);
 * <TimePicker value={time} onChange={setTime} />
 * ```
 */
export const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(
    (pickerProps, ref) => {
        const {
            value: controlledValue,
            defaultValue = null,
            onChange,
            placeholder = 'Select time…',
            variant = 'primary',
            size = 'md',
            disabled = false,
            use12Hour,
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
            defaultValue, onChange, inputRef, name, serialize: formatTime,
        });
        const [inputValue, setInputValue] = useState('');
        const [isInvalid, setIsInvalid] = useState(false);

        const containerRef = useRef<HTMLDivElement>(null);
        const {compact, native} = usePickerMode('time');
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

        const resolved12Hour = use12Hour ?? new Intl.DateTimeFormat(locale, {hour: 'numeric'}).resolvedOptions().hour12;

        const displayValue = useMemo(() => {
            if (!value) return '';
            if (resolved12Hour) {
                const d = new Date();
                d.setHours(value.hours, value.minutes, 0, 0);
                return new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit', hour12: true}).format(d);
            }
            return formatTime(value);
        }, [value, resolved12Hour, locale]);

        // Sync input state when value changes externally
        useEffect(() => {
            if (value) {
                setInputValue(displayValue);
                setIsInvalid(false);
            } else {
                setInputValue('');
                setIsInvalid(false);
            }
        }, [value, displayValue, resetVersion]);

        const handleClear = useCallback(
            (e: React.MouseEvent) => {
                e.stopPropagation();
                setValue(null);
                setInputValue('');
                setIsInvalid(false);
            },
            [setValue]
        );

        const handleTimeChange = useCallback(
            (hours: number, minutes: number) => {
                setValue({hours, minutes});
            },
            [setValue]
        );

        const handleNativeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value;
            if (!val) {
                setValue(null);
                return;
            }
            const time = parseTime(val);
            if (time) setValue(time);
        }, [setValue]);

        const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
            setInputValue(e.target.value);
            setIsInvalid(false);
        }, []);

        const handleInputCommit = useCallback(() => {
            if (inputValue === displayValue) return;
            if (!inputValue) {
                setIsInvalid(false);
                setValue(null);
                return;
            }

            const parsed = parseTime(inputValue);
            setIsInvalid(parsed === null);
            if (parsed) setValue(parsed);
            else setInputValue(displayValue);
        }, [displayValue, inputValue, setValue]);

        const handleTriggerKeyDown = useCallback(
            (e: KeyboardEvent<HTMLInputElement>) => {
                if (disabled) return;
                if (isPickerFocusShortcut(e, isOpen)) {
                    e.preventDefault();
                    setIsOpen(true);
                    focusContents();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (inputValue === displayValue) {
                        setIsOpen(!isOpen);
                    } else {
                        handleInputCommit();
                        setIsOpen(false);
                    }
                } else if (e.key === 'Escape' && isOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsOpen(false);
                } else if (e.key === 'Tab') {
                    setIsOpen(false);
                }
            },
            [disabled, displayValue, focusContents, handleInputCommit, inputValue, isOpen]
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

        const currentHours = value?.hours ?? 0;
        const currentMinutes = value?.minutes ?? 0;

        return (
            <div
                ref={mergedRef}
                id={pickerId}
                className={clsx(
                    'datepicker',
                    'datepicker-time',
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
                    {/* Clock icon */}
                    <span className="datepicker-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10"/>
                            <polyline points="12 6 12 12 16 14"/>
                        </svg>
                    </span>

                    <input
                        ref={inputRef}
                        type={native ? "time" : "text"}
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
                            aria-label="Clear time"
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
                        aria-label="Time picker"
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
                        <TimeInput
                            hours={currentHours}
                            minutes={currentMinutes}
                            colorBase={colorBase}
                            onChange={handleTimeChange}
                            use12Hour={resolved12Hour}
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

TimePicker.displayName = 'TimePicker';



