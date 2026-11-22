import {Col, Row, Textarea} from '@loreschaeffer/lyco-ui';

export const title = 'Basic Textarea';
export const description = <p>Use a native <code>textarea</code> with the <code>textarea-custom</code> class in HTML. Add <code>data-label</code> for a floating label, or associate a separate label with the native field.</p>;
export const order = 1;

export default function BasicExample() {
    return (
        <Row>
            <Col span={12} md={6} className="mb-4">
                <Textarea placeholder="Write a brief description of your project..."/>
            </Col>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="Project Description"
                    placeholder="Provide details about the goals, scope, and deliverables..."
                />
            </Col>
        </Row>
    );
}

export const vanillaHtml = `
<div class="mb-4">
  <textarea class="textarea-custom" name="summary" aria-label="Project summary" placeholder="Write something..."></textarea>
</div>

<div class="mb-4">
  <textarea class="textarea-custom" name="message" data-label="Your Message" data-resize="vertical" placeholder="Type your message here"></textarea>
</div>
`;
