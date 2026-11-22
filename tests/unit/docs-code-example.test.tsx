// @vitest-environment jsdom
import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, describe, expect, it} from 'vitest';
import {CodeExample} from '../../packages/docs/src/components/CodeExample';

const selectHtml = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
    .find(button => button.textContent === 'HTML')!.click();

describe('docs component previews', () => {
    const containers: Array<{container: HTMLElement; root: ReturnType<typeof createRoot>}> = [];
    afterEach(async () => {
        for (const {container, root} of containers.splice(0)) {
            await act(async () => root.unmount());
            container.remove();
        }
    });

    async function renderExample(vanillaHtml?: string) {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement('div');
        document.body.append(container);
        const root = createRoot(container);
        containers.push({container, root});
        await act(async () => root.render(<CodeExample title="Actions" reactCode="<button>React action</button>" vanillaHtml={vanillaHtml}>
            <button type="button">React action</button>
        </CodeExample>));
        return container;
    }

    it('loads authored markup and built package assets in a dedicated document', async () => {
        const markup = '<button type="button" data-lyco-toggle="modal" data-lyco-target="#dialog">HTML action</button>';
        const host = await renderExample(markup);
        const reactButton = Array.from(host.querySelectorAll('button')).find(button => button.textContent === 'React action')!;
        expect(host.querySelector('iframe')).toBeNull();
        await act(async () => selectHtml(host));
        const frame = host.querySelector('iframe[title="Actions HTML preview"]');
        expect(frame?.getAttribute('srcdoc')).toContain(markup);
        expect(frame?.getAttribute('srcdoc')).toContain('/lyco-preview-assets/vanilla.es.js');
        expect(frame?.getAttribute('srcdoc')).toContain('/lyco-preview-assets/lyco-ui.css');
        expect(host.querySelector('[data-lyco-toggle="modal"]')).toBeNull();
        expect(reactButton.closest('[hidden]')).not.toBeNull();
    });

    it('names generated HTML as static and leaves the snippet available', async () => {
        const host = await renderExample();
        await act(async () => selectHtml(host));
        expect(host.querySelector('iframe')).toBeNull();
        expect(host.textContent).toContain('Static HTML generated from the React example.');
        expect(host.querySelector('.docs-code-example__code-wrapper')?.textContent).toContain('React action');
    });
});
