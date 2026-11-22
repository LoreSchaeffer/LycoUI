import {Checkbox, Col, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Basic Usage';
export const description = <p>Bind a label to the checkbox. Add <code>indeterminate</code> in React or <code>data-lyco-indeterminate="true"</code> in HTML to display a mixed state. Clicking the label or pressing Space clears the mixed state and toggles the checkbox. A form reset restores the configured mixed state. Only the checked state controls form submission.</p>;
export const order = 1;

export const vanillaHtml = `
<label for="c1" class="checkbox checkbox-primary">
    <input type="checkbox" id="c1" class="checkbox-input">
    <span class="checkbox-control" aria-hidden="true"></span>
    <span class="checkbox-label">Accept terms and conditions</span>
</label>
<label for="c2" class="checkbox checkbox-primary">
    <input type="checkbox" id="c2" class="checkbox-input" checked>
    <span class="checkbox-control" aria-hidden="true"></span>
    <span class="checkbox-label">Subscribe to newsletter</span>
</label>
<label for="c3" class="checkbox">
    <input type="checkbox" id="c3" name="select-all" class="checkbox-input" data-lyco-indeterminate="true">
    <span class="checkbox-control" aria-hidden="true"></span>
    <span class="checkbox-label">Select all</span>
</label>
`;

export default function BasicExample() {
    return (
        <Row>
            <Col span={12} md={4} className="mb-4">
                <Checkbox label="Accept terms and conditions"/>
            </Col>
            <Col span={12} md={4} className="mb-4">
                <Checkbox label="Subscribe to newsletter" defaultChecked/>
            </Col>
            <Col span={12} md={4} className="mb-4">
                <Checkbox label="Disabled" disabled/>
            </Col>
            <Col span={12} md={4} className="mb-4">
                <Checkbox label="Select all" indeterminate/>
            </Col>
        </Row>
    );
}
