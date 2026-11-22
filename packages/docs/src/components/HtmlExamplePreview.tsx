import {useEffect, useMemo, useRef, useState, type CSSProperties, type SyntheticEvent} from 'react';
import {htmlPreviewDocument} from './html-preview-document';

interface HtmlExamplePreviewProps {
    title: string;
    markup: string;
    layout: 'row' | 'column';
    style?: CSSProperties;
}

export function HtmlExamplePreview({title, markup, layout, style}: HtmlExamplePreviewProps) {
    const resizeObserver = useRef<ResizeObserver | null>(null);
    const [failed, setFailed] = useState(false);
    const srcDoc = useMemo(() => htmlPreviewDocument(markup, import.meta.env.BASE_URL, layout), [layout, markup]);
    useEffect(() => () => resizeObserver.current?.disconnect(), []);

    const onLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
        resizeObserver.current?.disconnect();
        const frame = event.currentTarget;
        const doc = frame.contentDocument;
        const content = doc?.getElementById('lyco-preview-content');
        setFailed(!content || doc?.documentElement.dataset.lycoPreview !== 'ready');
        if (!content) return;
        const sizeToContent = () => {
            frame.style.height = `max(16rem, ${Math.ceil(content.getBoundingClientRect().height)}px)`;
        };
        sizeToContent();
        const Observer = doc?.defaultView?.ResizeObserver;
        if (Observer) {
            resizeObserver.current = new Observer(sizeToContent);
            resizeObserver.current.observe(content);
        }
    };

    return <div style={style}>
        {/* Repository-authored examples run in a separate document and load same-origin package modules. */}
        <iframe className="docs-code-example__html-preview" title={`${title} HTML preview`} srcDoc={srcDoc}
                sandbox="allow-scripts allow-same-origin allow-forms allow-downloads" onLoad={onLoad}/>
        {failed && <p className="docs-code-example__preview-status" role="status">The HTML preview could not load the Lyco UI package.</p>}
    </div>;
}
