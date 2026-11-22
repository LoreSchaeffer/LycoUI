import {useState} from 'react';
import {TimePicker} from '@loreschaeffer/lyco-ui';

export const title = 'TimePicker (12-hour AM/PM)';
export const description = 'Set `use12Hour` in React or `data-use-12-hour="true"` on the HTML input to add an AM/PM column to the Lyco picker.';
export const order = 3;

export const vanillaHtml = `
<input type="time" name="time" aria-label="Select time" data-lyco-timepicker data-use-12-hour="true" />
`;

export default function TimePicker12Example() {
    const [time, setTime] = useState<{ hours: number; minutes: number } | null>(null);

    return (
        <div style={{maxWidth: '300px'}}>
            <TimePicker
                value={time}
                onChange={setTime}
                placeholder="Select time..."
                use12Hour
            />
        </div>
    );
}
