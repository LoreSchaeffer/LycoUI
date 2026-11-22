import {nextTimeOptionIndex, timeHours12, timeHours24, timeMinutes, timePeriods} from './time-model';
import {centerPickerTimeSelections} from './picker-popover-focus';

export function renderTimePicker(
    container: HTMLElement,
    hours: number,
    minutes: number,
    use12Hour: boolean,
    onSelect: (hours: number, minutes: number) => void,
): void {
    const doc = container.ownerDocument;
    const activeColumn = container.contains(doc.activeElement)
        ? doc.activeElement?.closest('[role="listbox"]')?.getAttribute('aria-label')
        : undefined;
    const baseId = container.closest('[role="dialog"]')!.id;
    const root = doc.createElement('div');
    root.className = 'datepicker-time';
    const label = doc.createElement('span');
    label.className = 'datepicker-time-label';
    label.textContent = 'Time';
    root.append(label);
    const columns = doc.createElement('div');
    columns.className = 'datepicker-time-columns';
    let focusTarget: HTMLDivElement | undefined;

    const addColumn = <T extends string | number>(
        id: string, name: string, values: readonly T[], selected: T, onClick: (value: T) => void,
    ): void => {
        const column = doc.createElement('div');
        column.className = 'datepicker-time-col';
        column.tabIndex = 0;
        column.setAttribute('role', 'listbox');
        column.setAttribute('aria-label', name);
        if (name === activeColumn) focusTarget = column;

        const options = values.map((value) => {
            const option = doc.createElement('div');
            option.id = `${baseId}-${id}-${value}`;
            option.className = 'datepicker-time-item';
            option.setAttribute('role', 'option');
            option.textContent = typeof value === 'number' ? String(value).padStart(2, '0') : value;
            const isSelected = value === selected;
            option.classList.toggle('is-selected', isSelected);
            option.setAttribute('aria-selected', String(isSelected));
            option.addEventListener('click', () => onClick(value));
            column.append(option);
            return option;
        });
        const index = values.indexOf(selected);
        const active = options[index];
        if (active) column.setAttribute('aria-activedescendant', active.id);

        column.addEventListener('keydown', (event) => {
            const next = nextTimeOptionIndex(event.key, index, options.length);
            if (next === undefined) return;
            event.preventDefault();
            if (next !== index) options[next].click();
        });
        columns.append(column);
    };

    const period = hours >= 12 ? 'PM' : 'AM';
    addColumn('hours', 'Hours', use12Hour ? timeHours12 : timeHours24, use12Hour ? hours % 12 || 12 : hours, (hour) => {
        onSelect(use12Hour ? (period === 'PM' ? (hour % 12) + 12 : hour % 12) : hour, minutes);
    });
    const separator = doc.createElement('span');
    separator.className = 'datepicker-time-separator';
    separator.setAttribute('aria-hidden', 'true');
    separator.textContent = ':';
    columns.append(separator);
    addColumn('minutes', 'Minutes', timeMinutes, minutes, (minute) => onSelect(hours, minute));
    if (use12Hour) {
        addColumn('period', 'AM/PM', timePeriods, period, (value) => onSelect(hours % 12 + (value === 'PM' ? 12 : 0), minutes));
    }
    root.append(columns);
    container.replaceChildren(root);
    centerPickerTimeSelections(container);
    focusTarget?.focus();
}
