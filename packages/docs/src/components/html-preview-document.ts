export const previewAssetDirectory = 'lyco-preview-assets';

const escapeAttribute = (value: string) => value.replace(/[&"<>]/g, character => ({'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'}[character]!));

export function htmlPreviewDocument(markup: string, baseUrl: string, layout: 'row' | 'column'): string {
    const assets = `${baseUrl.replace(/\/?$/, '/')}${previewAssetDirectory}/`;
    const css = escapeAttribute(`${assets}lyco-ui.css`);
    const imports = JSON.stringify({imports: {'@loreschaeffer/lyco-ui/vanilla': `${assets}vanilla.es.js`}}).replace(/</g, '\\u003c');
    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="${css}">
    <style>
        html, body { margin: 0; min-height: 0; background: var(--surface-base); }
        #lyco-preview-content {
            box-sizing: border-box;
            display: flex;
            flex-flow: ${layout === 'column' ? 'column nowrap' : 'row wrap'};
            align-items: flex-start;
            gap: var(--spacing-4);
            padding: var(--spacing-8);
        }
        #lyco-preview-content > * { min-width: 0; max-width: 100%; }
        #lyco-preview-content .code-inline { white-space: normal; overflow-wrap: anywhere; }
    </style>
    <script type="importmap">${imports}</script>
</head>
<body>
    <main id="lyco-preview-content">${markup}</main>
    <script type="module">
        import '@loreschaeffer/lyco-ui/vanilla';
        document.documentElement.dataset.lycoPreview = 'ready';
    </script>
</body>
</html>`;
}
