import {Col, ProgressBar, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Basic Progress';
export const description = <p>Set <code>value</code> and <code>max</code> in React, or use <code>data-lyco-progress</code> with <code>data-value</code> and <code>data-max</code> in HTML. The displayed fill and the accessible range update together.</p>;
export const order = 1;

export const vanillaHtml = `
<div class="mb-4">
  <div class="text-sm fw-bold mb-2">Downloading...</div>
  <div class="progress" data-lyco-progress data-value="45" data-max="100" aria-label="Downloading">
    <div class="progress-bar"></div>
  </div>
</div>
`;

export default function BasicExample() {
    return (
        <Row>
            <Col span={6} className="mb-8">
                <div className="text-sm fw-bold mb-2 text-secondary">Downloading... (45%)</div>
                <ProgressBar value={45} max={100} aria-label="Downloading"/>
            </Col>
            <Col span={6}>
                <div className="text-sm fw-bold mb-2 text-secondary">Uploading... (80%)</div>
                <ProgressBar value={80} max={100} aria-label="Uploading"/>
            </Col>
        </Row>
    );
}
