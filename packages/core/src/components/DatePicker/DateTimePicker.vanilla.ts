import {formatLocalDate, parseLocalDate} from './date-model';
import {formatTime, parsePickerTime} from './time-model';
import {createPickerShell, type PickerShell} from './PickerRenderer';
import {renderCalendar} from './PickerCalendar.vanilla';
import {renderTimePicker} from './PickerTimeWheel.vanilla';
import {bindPickerField, type PickerFieldBinding} from './picker-field.vanilla';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';

function parsePickerDateTime(value: string) {
  const parts = /^(\d{4}-\d{2}-\d{2})[T ](.+)$/.exec(value);
  if (!parts) return null;
  const date = parseLocalDate(parts[1]);
  const time = parsePickerTime(parts[2]);
  return date && time ? {date, time} : null;
}

function formatPickerDateTime(date: Date, time: NonNullable<ReturnType<typeof parsePickerTime>>): string {
  return `${formatLocalDate(date)}T${formatTime(time)}${time.seconds}`;
}

function dateTimeSortKey(value: string): string {
  const [dateAndTime, fraction = ''] = value.split('.');
  const withSeconds = dateAndTime.length === 16 ? `${dateAndTime}:00` : dateAndTime;
  return `${withSeconds}.${fraction.padEnd(3, '0')}`;
}

export class LycoDateTimePickerController {
  private readonly input: HTMLInputElement;
  private readonly shell: PickerShell;
  private readonly calendarSection: HTMLDivElement;
  private readonly timeSection: HTMLDivElement;
  private readonly field: PickerFieldBinding;
  private viewDate = new Date();
  private draftDate: Date | null = null;
  private draftTime = {hours: 0, minutes: 0, seconds: ''};

  constructor(input: HTMLInputElement) {
    this.input = input;
    this.shell = createPickerShell(input, 'datetime', 'Date and time picker', () => this.field.prepareOpen());
    const doc = input.ownerDocument;
    const body = doc.createElement('div');
    body.className = 'datepicker-datetime-body';
    this.calendarSection = doc.createElement('div');
    this.calendarSection.className = 'datepicker-calendar-section';
    this.timeSection = doc.createElement('div');
    this.timeSection.className = 'datepicker-time-section';
    body.append(this.calendarSection, this.timeSection);

    const footer = doc.createElement('div');
    footer.className = 'datepicker-datetime-footer';
    const apply = doc.createElement('button');
    apply.type = 'button';
    apply.className = 'datepicker-btn datepicker-btn-primary';
    apply.textContent = 'Apply';
    apply.addEventListener('click', () => {
      this.shell.close(true);
      if (this.draftDate) this.field.commit(formatPickerDateTime(this.draftDate, this.draftTime));
    });
    footer.append(apply);
    this.shell.popover.append(body, footer);
    this.field = bindPickerField(input, this.shell, {
      kind: 'datetime',
      normalize: (value) => this.normalize(value),
      render: (value) => {
        const parsed = parsePickerDateTime(value);
        this.draftDate = parsed?.date ?? null;
        this.draftTime = parsed?.time ?? {hours: 0, minutes: 0, seconds: ''};
        this.viewDate = this.draftDate ?? new Date();
        this.renderCalendar();
        this.renderTime();
      },
    });
    this.field.refresh();
  }

  private renderCalendar(): void {
    const min = this.input.min ? parseLocalDate(this.input.min.slice(0, 10)) ?? undefined : undefined;
    const max = this.input.max ? parseLocalDate(this.input.max.slice(0, 10)) ?? undefined : undefined;
    renderCalendar(this.calendarSection, this.viewDate, this.draftDate, min, max, (date) => {
      this.draftDate = date;
      this.viewDate = date;
      this.renderCalendar();
    }, (date) => {
      this.viewDate = date;
      this.renderCalendar();
    });
  }

  private renderTime(): void {
    const {hours, minutes} = this.draftTime;
    const use12Hour = this.input.getAttribute('data-use-12-hour') === 'true';
    renderTimePicker(this.timeSection, hours, minutes, use12Hour, (nextHours, nextMinutes) => {
      this.draftTime = {hours: nextHours, minutes: nextMinutes, seconds: this.draftTime.seconds};
      this.renderTime();
    });
  }

  private normalize(value: string): string | null {
    if (value === '') return '';
    const parsed = parsePickerDateTime(value);
    if (!parsed) return null;
    const normalized = formatPickerDateTime(parsed.date, parsed.time);
    const key = dateTimeSortKey(normalized);
    const min = parsePickerDateTime(this.input.min);
    const max = parsePickerDateTime(this.input.max);
    if (min) {
      const value = formatPickerDateTime(min.date, min.time);
      if (key < dateTimeSortKey(value)) return value;
    }
    if (max) {
      const value = formatPickerDateTime(max.date, max.time);
      if (key > dateTimeSortKey(value)) return value;
    }
    return normalized;
  }

  destroy(): void {
    this.field.destroy();
    this.shell.destroy();
  }
}

export function initLycoDateTimePickers(root: ParentNode = document): void {
  elementsInRoot<HTMLInputElement>(root, 'input[data-lyco-datetimepicker]').forEach((input) => {
    if (!input.parentNode || input.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    if (controllerRegistry.get(input, 'datetimepicker')) return;
    controllerRegistry.register(input, 'datetimepicker', new LycoDateTimePickerController(input));
  });
}
