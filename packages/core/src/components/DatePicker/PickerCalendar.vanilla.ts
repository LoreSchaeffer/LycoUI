import {calendarDay, calendarDays, calendarMonth, calendarWeekdays, moveCalendarFocus, moveCalendarMonth} from './calendar-model';
import {clampDate} from './date-model';

function focusCalendarDay(container: HTMLElement, date: Date): void {
    const cell = container.querySelector<HTMLButtonElement>(`[data-calendar-day="${date.getTime()}"]`);
    if (!cell || cell.disabled || container.closest('[hidden]')) return;
    const previous = container.querySelector<HTMLButtonElement>('[role="gridcell"][tabindex="0"]');
    if (previous) previous.tabIndex = -1;
    cell.tabIndex = 0;
    cell.focus();
}

export function renderCalendar(
    container: HTMLElement,
    viewDate: Date,
    selected: Date | null,
    minDate: Date | undefined,
    maxDate: Date | undefined,
    onSelect: (date: Date) => void,
    onView: (date: Date) => void,
): void {
    const doc = container.ownerDocument;
    const min = minDate && calendarDay(minDate);
    const max = maxDate && calendarDay(maxDate);
    const view = clampDate(calendarDay(viewDate), min, max);
    const month = calendarMonth(view);
    const selectedDay = selected && calendarDay(selected);
    const initialDay = clampDate(selectedDay && calendarMonth(selectedDay) === month ? selectedDay : view, min, max);
    const monthLabel = new Intl.DateTimeFormat(undefined, {month: 'long', year: 'numeric'}).format(view);

    const calendar = doc.createElement('div');
    calendar.className = 'datepicker-calendar';
    const header = doc.createElement('div');
    header.className = 'datepicker-cal-header';
    const title = doc.createElement('span');
    title.className = 'datepicker-cal-title';
    title.setAttribute('aria-live', 'polite');
    title.textContent = monthLabel;
    const monthButton = (difference: -1 | 1, label: string, symbol: string) => {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'datepicker-cal-nav-btn';
        button.setAttribute('aria-label', label);
        button.textContent = symbol;
        const target = clampDate(moveCalendarMonth(initialDay, difference), min, max);
        button.disabled = calendarMonth(target) === month;
        button.addEventListener('click', () => {
            const restoreFocus = doc.activeElement === button;
            onView(target);
            if (!restoreFocus) return;
            const replacement = container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]:enabled`);
            if (replacement) replacement.focus();
            else focusCalendarDay(container, target);
        });
        return button;
    };
    header.append(monthButton(-1, 'Previous month', '‹'), title, monthButton(1, 'Next month', '›'));

    const grid = doc.createElement('div');
    grid.className = 'datepicker-cal-grid';
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', monthLabel);
    const addRow = (): HTMLDivElement => {
        const row = doc.createElement('div');
        row.className = 'datepicker-cal-row';
        row.setAttribute('role', 'row');
        grid.append(row);
        return row;
    };
    const weekdays = addRow();
    for (const name of calendarWeekdays) {
        const day = doc.createElement('span');
        day.className = 'datepicker-cal-day-header';
        day.setAttribute('role', 'columnheader');
        day.textContent = name;
        weekdays.append(day);
    }

    const days = calendarDays(view);
    for (let week = 0; week < days.length; week += 7) {
        const row = addRow();
        for (const date of days.slice(week, week + 7)) {
            const button = doc.createElement('button');
            const timestamp = date.getTime();
            const isSelected = timestamp === selectedDay?.getTime();
            const disabled = !!((min && date < min) || (max && date > max));
            button.type = 'button';
            button.className = 'datepicker-cal-cell datepicker-cal-day';
            button.dataset.calendarDay = String(timestamp);
            button.setAttribute('role', 'gridcell');
            button.setAttribute('aria-selected', String(isSelected));
            button.classList.toggle('is-selected', isSelected);
            button.classList.toggle('is-outside', calendarMonth(date) !== month);
            button.classList.toggle('is-disabled', disabled);
            button.textContent = String(date.getDate());
            button.disabled = disabled;
            button.tabIndex = !disabled && timestamp === initialDay.getTime() ? 0 : -1;
            button.addEventListener('click', () => {
                const restoreFocus = doc.activeElement === button;
                onSelect(date);
                if (restoreFocus) focusCalendarDay(container, date);
            });
            button.addEventListener('keydown', (event) => {
                const next = moveCalendarFocus(date, event.key);
                if (!next) return;
                event.preventDefault();
                const target = clampDate(next, min, max);
                if (calendarMonth(target) !== month) onView(target);
                focusCalendarDay(container, target);
            });
            row.append(button);
        }
    }
    calendar.append(header, grid);
    container.replaceChildren(calendar);
}
