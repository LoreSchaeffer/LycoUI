import {type KeyboardEvent, useId} from 'react';
import type React from 'react';
import {calendarDay} from './calendar-model';
import {calendarCellClass, calendarWeekdayClass} from './picker-markup';

export interface CalendarGridProps {
    rows: Date[][];
    dayNames: readonly string[];
    label: string;
    focusedDayTime: number;
    selectedDayTime?: number;
    todayTime: number;
    viewMonth: number;
    isDateDisabled: (day: Date) => boolean;
    onSelectDay: (day: Date) => void;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

/** Presentational calendar grid; navigation and date arithmetic remain in Calendar. */
export function CalendarGrid({rows, dayNames, label, focusedDayTime, selectedDayTime, todayTime, viewMonth, isDateDisabled, onSelectDay, onKeyDown}: CalendarGridProps): React.ReactElement {
    const gridId = useId();
    const hasActiveDay = rows.some(week => week.some(day => calendarDay(day).getTime() === focusedDayTime));
    return <div className="datepicker-cal-grid" role="grid" aria-label={label}
                aria-activedescendant={hasActiveDay ? `${gridId}-${focusedDayTime}` : undefined} tabIndex={0} onKeyDown={onKeyDown}>
        <div className="datepicker-cal-row" role="row">
            {dayNames.map((name) => <div key={name} className={calendarWeekdayClass} role="columnheader" aria-label={name}>{name}</div>)}
        </div>
        {rows.map((week, rowIndex) => <div key={rowIndex} className="datepicker-cal-row" role="row">
            {week.map((day) => {
                const dayTime = calendarDay(day).getTime();
                const states = {
                    outside: day.getMonth() !== viewMonth, selected: dayTime === selectedDayTime,
                    today: dayTime === todayTime, disabled: isDateDisabled(day), focused: dayTime === focusedDayTime,
                };
                return <div key={dayTime} id={`${gridId}-${dayTime}`} className={calendarCellClass(states)} role="gridcell"
                            aria-selected={states.selected} aria-disabled={states.disabled} onClick={() => onSelectDay(day)}>{day.getDate()}</div>;
            })}
        </div>)}
    </div>;
}
