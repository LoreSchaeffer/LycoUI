import './CodeExample.scss';
import React, {type CSSProperties, useCallback, useMemo, useState} from 'react';
import {FiCheck, FiCopy} from 'react-icons/fi';
import clsx from 'clsx';
import {renderToStaticMarkup} from "react-dom/server";
import {formatHtml} from "../utils/html-formatter.ts";
import {formatReact} from "../utils/react-formatter.ts";
import {dedent} from "../utils/code-formatter.ts";
import {Code, Tabs, TabsList, TabTrigger} from '@loreschaeffer/lyco-ui';
import {HtmlExamplePreview} from './HtmlExamplePreview';

export interface CodeExampleProps {
    title: string;
    description?: React.ReactNode;
    reactCode: string;
    htmlHint?: string;
    vanillaHtml?: string;
    previewLayout?: 'row' | 'column';
    previewStyles?: CSSProperties;
    children: React.ReactNode;
}

export const CodeExample: React.FC<CodeExampleProps> = ({
                                                            title,
                                                            description,
                                                            reactCode,
                                                            htmlHint,
                                                            vanillaHtml,
                                                            previewLayout = 'row',
                                                            previewStyles,
                                                            children
                                                        }) => {
    const [activeTab, setActiveTab] = useState<'react' | 'html'>('react');
    const [isCopied, setIsCopied] = useState<boolean>(false);
    const authoredHtml = vanillaHtml?.trim() ? vanillaHtml : undefined;

    const generatedHtml = useMemo(() => {
        if (activeTab !== 'html') return '';
        let rawHtml = authoredHtml;
        if (!rawHtml) {
            try {
                rawHtml = renderToStaticMarkup(<>{children}</>);
            } catch {
                return '';
            }
        }
        const beautifiedHtml = formatHtml(rawHtml);

        if (!htmlHint) return beautifiedHtml;

        const safeHtmlHint = htmlHint.replace(/-->/g, '-- >').trim();
        return `<!-- ${safeHtmlHint} -->\n${beautifiedHtml}`;
    }, [activeTab, authoredHtml, children, htmlHint]);

    const activeCode = dedent(activeTab === 'react' ? formatReact(reactCode) : generatedHtml);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(activeCode);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch {
            // Silently ignore clipboard errors
        }
    }, [activeCode]);

    return (
        <section className="docs-code-example">
            <h2 className="docs-code-example__title">{title}</h2>

            {description && (
                <div className="docs-code-example__description">
                    {description}
                </div>
            )}

            <div className="docs-code-example__container">
                <div className={clsx('docs-code-example__preview', `layout-${previewLayout}`)} style={previewStyles} hidden={activeTab !== 'react'}>
                    {children}
                </div>
                {activeTab === 'html' && (authoredHtml
                    ? <HtmlExamplePreview title={title} markup={authoredHtml} layout={previewLayout} style={previewStyles}/>
                    : <p className="docs-code-example__preview-status">{generatedHtml
                        ? 'Static HTML generated from the React example.'
                        : 'An HTML snippet is unavailable for this example.'}</p>)}

                <div className="docs-code-example__bottom-section">
                    <div className="docs-code-example__toolbar">
                        <Tabs value={activeTab} onChange={(k) => setActiveTab(k as 'react' | 'html')}>
                            <TabsList>
                                <TabTrigger value="react">React</TabTrigger>
                                <TabTrigger value="html">HTML</TabTrigger>
                            </TabsList>
                        </Tabs>

                        <button
                            type="button"
                            className="docs-code-example__copy"
                            onClick={handleCopy}
                            disabled={!activeCode}
                            aria-label="Copy code to clipboard"
                            title="Copy code"
                        >
                            {isCopied ? <FiCheck className="text-green"/> : <FiCopy/>}
                        </button>
                    </div>

                    {activeCode && <div className="docs-code-example__code-wrapper">
                        <Code
                            code={activeCode}
                            language={activeTab === 'react' ? 'tsx' : 'html'}
                        />
                    </div>}
                </div>
            </div>
        </section>
    );
};
