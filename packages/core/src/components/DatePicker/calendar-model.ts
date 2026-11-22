export const calendarWeekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function calendarDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function calendarMonth(date: Date): number {
    return date.getFullYear() * 12 + date.getMonth();
}

function mondayIndex(date: Date): number {
    return (date.getDay() + 6) % 7;
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function calendarDays(view: Date): Date[] {
    const start = new Date(view.getFullYear(), view.getMonth(), 1);
    const offset = mondayIndex(start);
    return Array.from({length: 42}, (_, index) => addDays(start, index - offset));
}

export function moveCalendarMonth(date: Date, difference: number): Date {
    const lastDay = new Date(date.getFullYear(), date.getMonth() + difference + 1, 0).getDate();
    return new Date(date.getFullYear(), date.getMonth() + difference, Math.min(date.getDate(), lastDay));
}

export function moveCalendarFocus(date: Date, key: string): Date | undefined {
    switch (key) {
        case 'ArrowLeft': return addDays(date, -1);
        case 'ArrowRight': return addDays(date, 1);
        case 'ArrowUp': return addDays(date, -7);
        case 'ArrowDown': return addDays(date, 7);
        case 'Home': return addDays(date, -mondayIndex(date));
        case 'End': return addDays(date, 6 - mondayIndex(date));
        case 'PageUp': return moveCalendarMonth(date, -1);
        case 'PageDown': return moveCalendarMonth(date, 1);
        default: return undefined;
    }
}
