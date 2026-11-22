import {formatTime, parsePickerTime} from './time-model';
import {createPickerShell, isPickerInput, type PickerShell} from './PickerRenderer';
import {renderTimePicker} from './PickerTimeWheel.vanilla';
import {bindPickerField, type PickerFieldBinding} from './picker-field.vanilla';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';

export class LycoTimePickerController {
  private readonly input: HTMLInputElement;
  private readonly shell: PickerShell;
  private readonly field: PickerFieldBinding;

  constructor(input: HTMLInputElement) {
    this.input = input;
    this.shell = createPickerShell(input, 'time', 'Time picker', () => this.field.prepareOpen());
    this.field = bindPickerField(input, this.shell, {
      kind: 'time',
      normalize: (value) => {
        if (value === '') return '';
        const time = parsePickerTime(value);
        return time ? formatTime(time) + time.seconds : null;
      },
      render: (value) => this.renderPopover(value),
    });
    this.field.refresh();
  }

  private renderPopover(value: string): void {
    const time = parsePickerTime(value) ?? {hours: 0, minutes: 0, seconds: ''};
    renderTimePicker(this.shell.popover, time.hours, time.minutes, this.input.getAttribute('data-use-12-hour') === 'true', (hours, minutes) => {
      this.field.commit(formatTime({hours, minutes}) + time.seconds);
    });
  }

  destroy(): void {
    this.field.destroy();
    this.shell.destroy();
  }
}

export function initLycoTimePickers(root: ParentNode = document): void {
  elementsInRoot(root, '[data-lyco-timepicker]').forEach((input) => {
    if (!isPickerInput(input, 'time') || !input.parentNode) return;
    if (controllerRegistry.get(input, 'timepicker')) return;
    controllerRegistry.register(input, 'timepicker', new LycoTimePickerController(input));
  });
}
