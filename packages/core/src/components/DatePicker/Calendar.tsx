import {forwardRef, type KeyboardEvent, memo, useCallback, useEffect, useMemo, useState} from 'react';
import {CalendarGrid} from './CalendarGrid.tsx';
import {calendarDay, calendarDays, calendarMonth, calendarWeekdays, moveCalendarFocus} from './calendar-model';
import {clampDate} from './date-model';

export interface CalendarProps {
    /** The month/year currently displayed in the calendar. */
    viewDate: Date;
    /** The currently selected date, or null if none. */
    selectedDate: Date | null;
    /** The earliest selectable date. */
    minDate?: Date;
    /** The maximum selectable date. */
    maxDate?: Date;
    /** CSS variable value for the active/selected color, e.g. "var(--blue-500)". */
    colorBase: string;
    /** Called when the user selects a day cell. */
    onSelectDate: (d: Date) => void;
    /** Called when the user clicks the previous-month button. */
    onPrevMonth: () => void;
    /** Called when the user clicks the next-month button. */
    onNextMonth: () => void;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat(undefined, {month: 'long', year: 'numeric'});

/**
 * Internal calendar grid component. Renders a month view with keyboard navigation.
 * Uses ARIA `role="grid"`, `role="row"`, `role="gridcell"` for full accessibility.
 * Wrapped in `React.memo` to prevent unnecessary re-renders.
 */
const Calendar = memo(forwardRef<HTMLDivElement, CalendarProps>(function Calendar({
                                                                                      viewDate,
                                                                                      selectedDate,
                                                                                      minDate,
                                                                                      maxDate,
                                                                                      onSelectDate,
                                                                                      onPrevMonth,
                                                                                      onNextMonth,
                                                                                  }, ref) {
    const today = useMemo(() => calendarDay(new Date()), []);
    const selectedNorm = useMemo(() => selectedDate ? calendarDay(selectedDate) : null, [selectedDate]);
    const minNorm = useMemo(() => minDate ? calendarDay(minDate) : null, [minDate]);
    const maxNorm = useMemo(() => maxDate ? calendarDay(maxDate) : null, [maxDate]);

    const days = useMemo(() => calendarDays(viewDate), [viewDate]);

    const [focusedDay, setFocusedDay] = useState<Date>(() => {
        if (selectedDate) return calendarDay(selectedDate);
        return calendarDay(viewDate);
    });

    // Update focusedDay when viewDate changes (month navigation)
    useEffect(() => {
        setFocusedDay(prev => {
            const inNewMonth = prev.getMonth() === viewDate.getMonth() && prev.getFullYear() === viewDate.getFullYear();
            if (inNewMonth) return prev;
            return new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
        });
    }, [viewDate]);

    const isDateDisabled = useCallback((d: Date): boolean => {
        const n = calendarDay(d);
        if (minNorm && n < minNorm) return true;
        if (maxNorm && n > maxNorm) return true;
        return false;
    }, [minNorm, maxNorm]);

    const handleSelectDay = useCallback((d: Date) => {
        if (isDateDisabled(d)) return;
        setFocusedDay(calendarDay(d));
        onSelectDate(d);
    }, [isDateDisabled, onSelectDate]);

    const handleGridKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectDay(focusedDay);
            return;
        }
        const nextDay = moveCalendarFocus(focusedDay, e.key);
        if (!nextDay) return;
        e.preventDefault();
        const target = clampDate(nextDay, minNorm ?? undefined, maxNorm ?? undefined);
        setFocusedDay(target);
        const difference = calendarMonth(target) - calendarMonth(viewDate);
        if (difference < 0) onPrevMonth();
        else if (difference > 0) onNextMonth();
    }, [focusedDay, viewDate, minNorm, maxNorm, handleSelectDay, onPrevMonth, onNextMonth]);

    const monthYearLabel = useMemo(() => MONTH_FORMATTER.format(viewDate), [viewDate]);

    // Build 6 rows of 7 days
    const rows = useMemo(() => {
        const result: Date[][] = [];
        for (let i = 0; i < 42; i += 7) {
            result.push(days.slice(i, i + 7));
        }
        return result;
    }, [days]);

    const focusedDayTime = focusedDay.getTime();

    return (
        <div className="datepicker-calendar" ref={ref}>
            {/* Header */}
            <div className="datepicker-cal-header">
                <button
                    type="button"
                    className="datepicker-cal-nav-btn"
                    onClick={onPrevMonth}
                    aria-label="Previous month"
                >
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15 18 9 12 15 6"/>
                    </svg>
                </button>
                <span className="datepicker-cal-title" aria-live="polite">{monthYearLabel}</span>
                <button
                    type="button"
                    className="datepicker-cal-nav-btn"
                    onClick={onNextMonth}
                    aria-label="Next month"
                >
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6"/>
                    </svg>
                </button>
            </div>

            <CalendarGrid
                rows={rows}
                dayNames={calendarWeekdays}
                label={monthYearLabel}
                focusedDayTime={focusedDayTime}
                selectedDayTime={selectedNorm?.getTime()}
                todayTime={today.getTime()}
                viewMonth={viewDate.getMonth()}
                isDateDisabled={isDateDisabled}
                onSelectDay={handleSelectDay}
                onKeyDown={handleGridKeyDown}
            />
        </div>
    );
}));

Calendar.displayName = 'Calendar';

export default Calendar;

