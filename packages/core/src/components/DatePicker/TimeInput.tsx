import {forwardRef, type KeyboardEvent, memo, useCallback, useEffect, useId, useRef} from 'react';
import clsx from 'clsx';
import {nextTimeOptionIndex, timeHours12, timeHours24, timeMinutes, timePeriods} from './time-model';

/** Internal props for the TimeInput sub-component. Not exported publicly. */
/**
 * Props for the TimeInput component.
 */
export interface TimeInputProps {
    /** Current hour value (0–23). */
    hours: number;
    /** Current minute value (0–59). */
    minutes: number;
    /** CSS variable value for the active/selected color. */
    colorBase: string;
    /** Called when the user selects a new time. */
    onChange: (hours: number, minutes: number) => void;
    /** Whether to display 12-hour format with AM/PM column. */
    use12Hour?: boolean;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Internal time input component showing scrollable columns for hours and minutes.
 * Uses `role="listbox"` / `role="option"` for accessibility.
 * Wrapped in `React.memo` to prevent unnecessary re-renders.
 */
const TimeInput = memo(forwardRef<HTMLDivElement, TimeInputProps>(function TimeInput(
    {hours, minutes, onChange, use12Hour = false},
    ref
) {
    const hoursRef = useRef<HTMLDivElement>(null);
    const minutesRef = useRef<HTMLDivElement>(null);
    const ampmRef = useRef<HTMLDivElement>(null);
    const optionId = useId();

    const isPM = hours >= 12;
    const currentAmPm = isPM ? 'PM' : 'AM';
    const displayHour = use12Hour ? (hours % 12 || 12) : hours;
    const hourOptions = use12Hour ? timeHours12 : timeHours24;

    // Scroll selected item into center of the column
    const scrollToSelected = useCallback((colRef: React.RefObject<HTMLDivElement | null>, selector: string) => {
        const col = colRef.current;
        if (!col) return;
        const target = col.querySelector(selector) as HTMLElement | null;
        if (target) {
            const colHeight = col.clientHeight;
            const itemTop = target.offsetTop;
            const itemHeight = target.clientHeight;
            col.scrollTop = itemTop - colHeight / 2 + itemHeight / 2;
        }
    }, []);

    useEffect(() => {
        scrollToSelected(hoursRef, '.is-selected');
    }, [displayHour, scrollToSelected, use12Hour]);

    useEffect(() => {
        scrollToSelected(minutesRef, '.is-selected');
    }, [minutes, scrollToSelected]);

    useEffect(() => {
        if (use12Hour) {
            scrollToSelected(ampmRef, '.is-selected');
        }
    }, [currentAmPm, scrollToSelected, use12Hour]);

    const handleHourClick = useCallback((h: number) => {
        let newHours = h;
        if (use12Hour) {
            if (h === 12) newHours = isPM ? 12 : 0;
            else newHours = isPM ? h + 12 : h;
        }
        onChange(newHours, minutes);
    }, [isPM, minutes, onChange, use12Hour]);

    const handleMinuteClick = useCallback((m: number) => {
        onChange(hours, m);
    }, [hours, onChange]);

    const handleAmPmClick = useCallback((val: 'AM' | 'PM') => {
        if (val === currentAmPm) return;
        const newHours = val === 'PM' ? hours + 12 : hours - 12;
        onChange(newHours, minutes);
    }, [currentAmPm, hours, minutes, onChange]);

    const handleHourKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const current = hourOptions.indexOf(displayHour);
        const next = nextTimeOptionIndex(event.key, current, hourOptions.length);
        if (next === undefined) return;
        event.preventDefault();
        if (next !== current) handleHourClick(hourOptions[next]);
    };

    const handleMinuteKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const next = nextTimeOptionIndex(event.key, minutes, timeMinutes.length);
        if (next === undefined) return;
        event.preventDefault();
        if (next !== minutes) handleMinuteClick(next);
    };

    const handleAmPmKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const current = timePeriods.indexOf(currentAmPm);
        const next = nextTimeOptionIndex(event.key, current, timePeriods.length);
        if (next === undefined) return;
        event.preventDefault();
        if (next !== current) handleAmPmClick(timePeriods[next]);
    };

    return (
        <div className="datepicker-time" ref={ref}>
            <span className="datepicker-time-label">Time</span>
            <div className="datepicker-time-columns">
                {/* Hours column */}
                <div
                    ref={hoursRef}
                    className="datepicker-time-col"
                    role="listbox"
                    aria-label="Hours"
                    aria-activedescendant={`${optionId}-hours-${displayHour}`}
                    tabIndex={0}
                    onKeyDown={handleHourKeyDown}
                >
                    {hourOptions.map(h => (
                        <div
                            key={h}
                            id={`${optionId}-hours-${h}`}
                            className={clsx('datepicker-time-item', h === displayHour && 'is-selected')}
                            role="option"
                            aria-selected={h === displayHour}
                            onClick={() => handleHourClick(h)}
                        >
                            {pad2(h)}
                        </div>
                    ))}
                </div>

                <span className="datepicker-time-separator" aria-hidden="true">:</span>

                {/* Minutes column */}
                <div
                    ref={minutesRef}
                    className="datepicker-time-col"
                    role="listbox"
                    aria-label="Minutes"
                    aria-activedescendant={`${optionId}-minutes-${minutes}`}
                    tabIndex={0}
                    onKeyDown={handleMinuteKeyDown}
                >
                    {timeMinutes.map(m => (
                        <div
                            key={m}
                            id={`${optionId}-minutes-${m}`}
                            className={clsx('datepicker-time-item', m === minutes && 'is-selected')}
                            role="option"
                            aria-selected={m === minutes}
                            onClick={() => handleMinuteClick(m)}
                        >
                            {pad2(m)}
                        </div>
                    ))}
                </div>

                {/* AM/PM column */}
                {use12Hour && (
                    <div
                        ref={ampmRef}
                        className="datepicker-time-col"
                        role="listbox"
                        aria-label="AM/PM"
                        aria-activedescendant={`${optionId}-period-${currentAmPm}`}
                        tabIndex={0}
                        onKeyDown={handleAmPmKeyDown}
                        style={{flex: 0.8}} // slightly smaller
                    >
                        {timePeriods.map(val => (
                            <div
                                key={val}
                                id={`${optionId}-period-${val}`}
                                className={clsx('datepicker-time-item', val === currentAmPm && 'is-selected')}
                                role="option"
                                aria-selected={val === currentAmPm}
                                onClick={() => handleAmPmClick(val)}
                            >
                                {val}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}));

TimeInput.displayName = 'TimeInput';

export default TimeInput;

