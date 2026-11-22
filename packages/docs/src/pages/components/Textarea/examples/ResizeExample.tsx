import {Col, Row, Textarea} from '@loreschaeffer/lyco-ui';

export const title = 'Resize Options';
export const description = 'Control the resizability of the textarea: vertical, horizontal, both, or none.';
export const order = 4;

export default function ResizeExample() {
    return (
        <Row>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="Both (Default)"
                    resize="both"
                    defaultValue="Drag the bottom right corner in any direction."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="Vertical"
                    resize="vertical"
                    defaultValue="Drag the bottom right corner up or down."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="Horizontal"
                    resize="horizontal"
                    defaultValue="Drag the bottom right corner left or right."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="None"
                    resize="none"
                    defaultValue="This textarea cannot be resized."
                />
            </Col>
        </Row>
    );
}

export const vanillaHtml = `
<div class="mb-4">
  <textarea class="textarea-custom" data-label="Both (Default)" data-resize="both">Drag the bottom right corner in any direction.</textarea>
</div>

<div class="mb-4">
  <textarea class="textarea-custom" data-label="Vertical" data-resize="vertical">Drag the bottom right corner up or down.</textarea>
</div>

<div class="mb-4">
  <textarea class="textarea-custom" data-label="Horizontal" data-resize="horizontal">Drag the bottom right corner left or right.</textarea>
</div>

<div class="mb-4">
  <textarea class="textarea-custom" data-label="None" data-resize="none">This textarea cannot be resized.</textarea>
</div>
`;
