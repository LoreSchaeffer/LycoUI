import {useState} from 'react';
import {TimePicker} from '@loreschaeffer/lyco-ui';

export const title = 'TimePicker (24-hour)';
export const description = 'A time picker in 24-hour format. Try typing a time like "14:30" directly into the input.';
export const order = 2;

export const vanillaHtml = `
<input type="time" name="time" aria-label="Select time" data-lyco-timepicker />
`;

export default function TimePicker24Example() {
    const [time, setTime] = useState<{ hours: number; minutes: number } | null>(null);

    return (
        <div style={{maxWidth: '300px'}}>
            <TimePicker
                value={time}
                onChange={setTime}
                placeholder="Select time..."
            />
        </div>
    );
}
