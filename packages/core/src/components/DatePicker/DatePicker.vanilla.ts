import {clampDate, formatLocalDate, parseLocalDate} from './date-model';
import {createPickerShell, isPickerInput, type PickerShell} from './PickerRenderer';
import {renderCalendar} from './PickerCalendar.vanilla';
import {bindPickerField, type PickerFieldBinding} from './picker-field.vanilla';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';

export class LycoDatePickerController {
  private readonly input: HTMLInputElement;
  private readonly shell: PickerShell;
  private readonly field: PickerFieldBinding;
  private viewDate = new Date();
  private selectedDate: Date | null = null;

  constructor(input: HTMLInputElement) {
    this.input = input;
    this.shell = createPickerShell(input, 'date', 'Date picker calendar', () => this.field.prepareOpen());
    this.field = bindPickerField(input, this.shell, {
      kind: 'date',
      normalize: (value) => {
        if (value === '') return '';
        const date = parseLocalDate(value);
        const {min, max} = this.getBounds();
        return date ? formatLocalDate(clampDate(date, min, max)) : null;
      },
      render: (value) => {
        this.selectedDate = parseLocalDate(value);
        this.viewDate = this.selectedDate ?? new Date();
        this.renderPopover();
      },
    });
    this.field.refresh();
  }

  private getBounds(): {min?: Date; max?: Date} {
    return {
      min: parseLocalDate(this.input.min) ?? undefined,
      max: parseLocalDate(this.input.max) ?? undefined,
    };
  }

  private renderPopover(): void {
    const {min, max} = this.getBounds();
    renderCalendar(this.shell.popover, this.viewDate, this.selectedDate, min, max, (date) => {
      this.shell.close(true);
      this.field.commit(formatLocalDate(date));
    }, (date) => {
      this.viewDate = date;
      this.renderPopover();
    });
  }

  destroy(): void {
    this.field.destroy();
    this.shell.destroy();
  }
}

export function initLycoDatePickers(root: ParentNode = document): void {
  elementsInRoot(root, '[data-lyco-datepicker]').forEach((input) => {
    if (!isPickerInput(input, 'date') || !input.parentNode) return;
    if (controllerRegistry.get(input, 'datepicker')) return;
    controllerRegistry.register(input, 'datepicker', new LycoDatePickerController(input));
  });
}
