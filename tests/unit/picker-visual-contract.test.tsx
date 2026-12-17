import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';
import Calendar from '../../packages/core/src/components/DatePicker/Calendar';
import {DatePicker} from '../../packages/core/src/components/DatePicker/DatePicker';
import {TimePicker} from '../../packages/core/src/components/DatePicker/TimePicker';
import {DateTimePicker} from '../../packages/core/src/components/DatePicker/DateTimePicker';
import {renderCalendar} from '../../packages/core/src/components/DatePicker/PickerCalendar.vanilla';
import {createPickerShell} from '../../packages/core/src/components/DatePicker/PickerRenderer';

const icons = (root: HTMLElement) => Array.from(root.querySelectorAll('svg'), svg => ({
    className: svg.getAttribute('class'),
    viewBox: svg.getAttribute('viewBox'),
    shapes: svg.innerHTML,
}));

it.each([
    ['date', DatePicker],
    ['time', TimePicker],
    ['datetime', DateTimePicker],
] as const)('shares desktop trigger icons for the %s picker', (kind, Picker) => {
    const react = document.createElement('div');
    react.innerHTML = renderToStaticMarkup(<Picker/>);
    const form = document.createElement('form');
    const input = document.createElement('input');
    form.append(input);
    document.body.append(form);
    const shell = createPickerShell(input, kind, 'Picker', () => {});
    try {
        expect(icons(shell.trigger)).toEqual(icons(react.querySelector('.datepicker-trigger')!));
        expect(shell.trigger.querySelector('.datepicker-icon')?.getAttribute('aria-hidden')).toBe('true');
    } finally {
        shell.destroy();
        form.remove();
    }
});

it('uses shared weekday and day states including today across the two calendars', () => {
    const date = new Date();
    const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    const react = document.createElement('div');
    react.innerHTML = renderToStaticMarkup(<Calendar viewDate={today} selectedDate={today} minDate={today} maxDate={tomorrow}
        colorBase="blue" onSelectDate={() => {}} onPrevMonth={() => {}} onNextMonth={() => {}}/>);
    const vanilla = document.createElement('div');
    renderCalendar(vanilla, today, today, today, tomorrow, () => {}, () => {});

    const headers = (calendar: HTMLElement) => Array.from(calendar.querySelectorAll('.datepicker-cal-day-header'), node => node.textContent);
    const cells = (calendar: HTMLElement) => Array.from(calendar.querySelectorAll('.datepicker-cal-cell'), node => ({
        day: node.textContent,
        selected: node.classList.contains('is-selected'),
        today: node.classList.contains('is-today'),
        disabled: node.classList.contains('is-disabled'),
        outside: node.classList.contains('is-outside'),
    }));
    expect(headers(vanilla)).toEqual(headers(react));
    expect(cells(vanilla)).toEqual(cells(react));
    expect(vanilla.querySelector('.is-today[aria-selected="true"]')?.textContent).toBe(String(today.getDate()));
    expect(icons(vanilla)).toEqual(icons(react));
});
