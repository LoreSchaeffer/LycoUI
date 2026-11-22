import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DatePicker, DateTimePicker, TimePicker} from '../../packages/core/src/index';

export interface PickerFixtureOptions {
  dateFormat?: string;
  locale?: string;
  use12Hour?: boolean;
  uncontrolled?: boolean;
  disabled?: boolean;
}

const initialDate = new Date(2026, 2, 10);
const initialTime = {hours: 9, minutes: 30};
const initialDateTime = new Date(2026, 2, 10, 9, 30);

function PickerFixture({dateFormat = 'yyyy-MM-dd', locale, use12Hour = false, uncontrolled, disabled}: PickerFixtureOptions) {
  const [date, setDate] = useState<Date | null>(initialDate);
  const [time, setTime] = useState<typeof initialTime | null>(initialTime);
  const [dateTime, setDateTime] = useState<Date | null>(initialDateTime);

  return <>
    <form id="react-picker-form">
      <fieldset>
        <DatePicker name="date" placeholder="Date" dateFormat={dateFormat} locale={locale}
                    {...(uncontrolled ? {defaultValue: initialDate} : {value: date, onChange: setDate})}/>
      </fieldset>
      <TimePicker name="time" placeholder="Time" locale={locale} use12Hour={use12Hour} disabled={disabled}
                  {...(uncontrolled ? {defaultValue: initialTime} : {value: time, onChange: setTime})}/>
    </form>
    <DateTimePicker name="when" form="react-picker-form" placeholder="Date and time" dateFormat={dateFormat}
                    locale={locale} use12Hour={use12Hour}
                    {...(uncontrolled ? {defaultValue: initialDateTime} : {value: dateTime, onChange: setDateTime})}/>
  </>;
}

export function mountPickerFixture(options?: PickerFixtureOptions) {
  const host = document.createElement('div');
  document.body.append(host);
  createRoot(host).render(<PickerFixture {...options}/>);
}
