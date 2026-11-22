import {useState} from 'react';
import {DatePicker} from '@loreschaeffer/lyco-ui';

export const title = 'Basic DatePicker';
export const description = 'A standard date picker with manual input support. On narrow screens, the picker uses the native date input when the browser supports it.';
export const order = 1;

export const vanillaHtml = `
<input type="date" name="date" aria-label="Select date" data-lyco-datepicker />
`;

export default function BasicDatePickerExample() {
    const [date, setDate] = useState<Date | null>(null);

    return (
        <div style={{maxWidth: '300px'}}>
            <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Select date..."
            />
        </div>
    );
}
