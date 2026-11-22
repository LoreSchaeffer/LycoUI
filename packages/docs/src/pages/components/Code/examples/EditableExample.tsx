import {useState} from 'react';
import {Code, Col, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Editable Code Block';
export const description = <p>Set <code>editable</code> in React or place a <code>.code-textarea</code> in the HTML block. The editor stays readable while syntax highlighting loads.</p>;
export const order = 4;
export const vanillaHtml = `
<div class="code-block" data-language="typescript" data-editable="true">
  <textarea class="code-textarea" aria-label="Code editor" spellcheck="false">interface User { id: number; }</textarea>
</div>
`;

export default function EditableExample() {
    const [code, setCode] = useState(`interface User {
  id: number;
  name: string;
}

const user: User = {
  id: 1,
  name: "Maple"
};`);

    return (
        <Row>
            <Col span={12}>
                <div className="lyco-p-4">
                    <Code
                        language="typescript"
                        code={code}
                        onChange={setCode}
                        editable
                        showCopy
                    />
                </div>
            </Col>
        </Row>
    );
}
