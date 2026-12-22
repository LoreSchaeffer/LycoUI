import {Col, Row, Textarea} from '@loreschaeffer/lyco-ui';

export const title = 'Validation States';
export const description = <p>Use <code>data-validation="valid"</code> or <code>"invalid"</code> to set the state in HTML. Use <code>"auto"</code> to validate native constraints after the user edits and blurs the field, or submits an invalid form. Omitting the attribute leaves visual validation off. Existing description IDs are retained when a message is added.</p>;
export const order = 2;

export default function ValidationExample() {
    return (
        <Row>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="User Biography"
                    validation="valid"
                    validationMessage="Biography meets the minimum length requirement."
                    defaultValue="I am a software engineer with over 5 years of experience in front-end development..."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <Textarea
                    label="Cover Letter"
                    validation="invalid"
                    validationMessage="Cover letter cannot be empty when applying for this role."
                />
            </Col>
        </Row>
    );
}

export const vanillaHtml = `
<div class="mb-4">
  <textarea class="textarea-custom" data-label="User Biography" data-validation="valid" data-validation-message="Looks good!">I am a software engineer.</textarea>
</div>

<div class="mb-4">
  <p id="cover-letter-hint">Tell us why you are applying.</p>
  <textarea class="textarea-custom" data-label="Cover Letter" data-validation="invalid" data-validation-message="This field is required." aria-describedby="cover-letter-hint" required></textarea>
</div>
`;
