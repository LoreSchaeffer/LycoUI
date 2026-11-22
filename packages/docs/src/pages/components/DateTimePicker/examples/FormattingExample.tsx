import {useState} from 'react';
import {DatePicker} from '@loreschaeffer/lyco-ui';

export const title = 'Formatting & Localization';
export const description = 'In React, set `dateFormat` and `locale` to format the displayed date. The native HTML field uses the browser’s date format and submits the value as YYYY-MM-DD.';
export const order = 5;

export const vanillaHtml = `
<input type="date" name="date" value="2026-09-15" aria-label="Select date" data-lyco-datepicker />
`;

export default function FormattingExample() {
    const [date, setDate] = useState<Date | null>(null);

    return (
        <div style={{maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '1rem'}}>
            <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Full Date Format (en-US)..."
                dateFormat="full"
                locale="en-US"
            />
            <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Custom Format (yyyy-MM-dd)..."
                dateFormat="yyyy-MM-dd"
            />
            <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Custom Format (dd/MM/yyyy)..."
                dateFormat="dd/MM/yyyy"
            />
        </div>
    );
}
