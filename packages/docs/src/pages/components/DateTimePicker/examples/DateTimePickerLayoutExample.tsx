import {useState} from 'react';
import {DateTimePicker} from '@loreschaeffer/lyco-ui';

export const title = 'DateTimePicker (Side-by-side Layout)';
export const description = 'The DateTimePicker combines both calendar and time wheels. On desktop, it uses a side-by-side layout. On mobile, it falls back to `<input type="datetime-local">`.';
export const order = 4;

export const vanillaHtml = `
<div style="max-width: 300px;">
  <input type="datetime-local" aria-label="Select date and time"
    data-lyco-datetimepicker data-use-12-hour="true" />
</div>
`;

export default function DateTimePickerLayoutExample() {
    const [dateTime, setDateTime] = useState<Date | null>(null);

    return (
        <div style={{maxWidth: '300px'}}>
            <DateTimePicker
                value={dateTime}
                onChange={setDateTime}
                placeholder="Select date and time..."
                use12Hour
            />
        </div>
    );
}
