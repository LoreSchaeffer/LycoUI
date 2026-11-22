import type {ChangeEvent, UIEvent} from 'react';

interface CodeEditorProps {
    code: string;
    editable: boolean;
    html: string | null;
    status: 'loading' | 'success' | 'error';
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
    onScroll: (event: UIEvent<HTMLTextAreaElement>) => void;
}

export function CodeEditor({code, editable, html, status, onChange, onScroll}: CodeEditorProps) {
    const highlighted = html && status === 'success';
    return <div className={highlighted ? 'code-body is-highlighted' : 'code-body'}>
        {editable && <textarea className="code-textarea" value={code} onChange={onChange} onScroll={onScroll} spellCheck={false} aria-label="Code editor"/>}
        {highlighted
            ? <div className="code-highlight" dangerouslySetInnerHTML={{__html: html}} aria-hidden={editable || undefined}/>
            : <div className="code-highlight" aria-hidden={editable || undefined}><pre><code>{code}</code></pre></div>}
    </div>;
}

