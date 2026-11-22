import {useState} from 'react';
import {Col, DatePicker, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Min & Max Constraints';
export const description = 'Set `minDate` and `maxDate` in React or `min` and `max` on the HTML input. The calendar disables dates outside the allowed range.';
export const order = 6;

export const vanillaHtml = `
<input type="date" name="date" value="2026-09-15" min="2026-09-01" max="2026-09-30"
  aria-label="Select a date in September 2026" data-lyco-datepicker />
`;

export default function MinMaxExample() {
    const [date, setDate] = useState<Date | null>(null);

    // Get today's date at midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Max date is 14 days from now
    const maxDate = new Date(today);
    maxDate.setDate(today.getDate() + 14);

    return (
        <Row>
            <Col span={12}>
                <div style={{maxWidth: '300px'}}>
                    <DatePicker
                        value={date}
                        onChange={setDate}
                        minDate={today}
                        maxDate={maxDate}
                        placeholder="Select date (next 14 days)..."
                    />
                </div>
            </Col>
        </Row>
    );
}
