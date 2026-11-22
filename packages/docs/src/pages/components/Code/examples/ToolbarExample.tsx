import {Code, Col, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Toolbar Options';
export const description = <p>Enable header toolbars with <code>showCopy</code>, <code>showDownload</code>, and <code>showLanguageSelector</code>.</p>;
export const order = 3;

export const vanillaHtml = `
<div class="code-block" data-language="css" data-file-name="styles">
  <div class="code-header">
    <div class="code-header-left">
      <select class="code-lang-select" aria-label="Language">
        <option value="css">css</option>
        <option value="html">html</option>
      </select>
    </div>
    <div class="code-header-right">
      <button type="button" class="code-action" title="Copy code" aria-label="Copy code">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>
      </button>
      <button type="button" class="code-action" title="Download code" aria-label="Download code">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></svg>
      </button>
    </div>
  </div>
  <div class="code-body">
    <pre class="code-highlight"><code>.card { border-radius: 8px; }</code></pre>
  </div>
</div>
`;

export default function ToolbarExample() {
    const code = `:root {
  --primary-color: #007bff;
}

.button {
  background-color: var(--primary-color);
  color: white;
  padding: 10px 20px;
  border-radius: 4px;
}`;

    return (
        <Row>
            <Col span={12}>
                <div className="lyco-p-4">
                    <Code
                        language="css"
                        code={code}
                        showCopy
                        showDownload
                        showLanguageSelector
                        fileName="styles"
                    />
                </div>
            </Col>
        </Row>
    );
}
