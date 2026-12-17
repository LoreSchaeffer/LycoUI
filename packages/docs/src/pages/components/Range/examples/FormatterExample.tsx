import {Col, Range, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Custom Formatter (Time)';
export const description = <p>Supply a custom function to format the tooltip value. In Vanilla JS, register your function in <code>window.lycoFormatters</code>.</p>;
export const order = 6;

export const vanillaHtml = `
<input type="range" class="range-custom" aria-label="Time" data-variant="warning"
       data-tooltip-format="timeFormat" min="0" max="300" value="125">
<script>
    window.lycoFormatters = {
        ...window.lycoFormatters,
        timeFormat(value) {
            const hours = Math.floor(value / 60);
            const minutes = value % 60;
            return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
        }
    };
</script>
`;

export default function FormatterExample() {
    const formatTime = (value: number) => {
        const hours = Math.floor(value / 60);
        const minutes = value % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    };

    return (
        <Row>
            <Col span={6}>
                <Range aria-label="Time" variant="warning" min={0} max={300} defaultValue={125} tooltipFormatter={formatTime}/>
            </Col>
        </Row>
    );
}
