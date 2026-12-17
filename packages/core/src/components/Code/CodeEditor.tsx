import {useLayoutEffect, useRef, type ChangeEvent} from 'react';

interface CodeEditorProps {
    code: string;
    editable: boolean;
    html: string | null;
    status: 'loading' | 'success' | 'error';
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
}

export function CodeEditor({code, editable, html, status, onChange}: CodeEditorProps) {
    const editorRef = useRef<HTMLTextAreaElement>(null);
    const highlightRef = useRef<HTMLDivElement>(null);
    const syncScroll = () => {
        const editor = editorRef.current;
        const pre = highlightRef.current?.querySelector('pre');
        if (!editor || !pre) return;
        pre.scrollTop = editor.scrollTop;
        pre.scrollLeft = editor.scrollLeft;
    };
    useLayoutEffect(syncScroll, [code, editable, html, status]);
    const highlighted = html && status === 'success';
    return <div className={highlighted ? 'code-body is-highlighted' : 'code-body'}>
        {editable && <textarea ref={editorRef} className="code-textarea" value={code} onChange={onChange} onScroll={syncScroll} spellCheck={false} aria-label="Code editor"/>}
        {highlighted
            ? <div ref={highlightRef} className="code-highlight" dangerouslySetInnerHTML={{__html: html}} aria-hidden={editable || undefined}/>
            : <div ref={highlightRef} className="code-highlight" aria-hidden={editable || undefined}><pre><code>{code}</code></pre></div>}
    </div>;
}

