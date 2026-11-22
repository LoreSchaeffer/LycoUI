import {expect, test} from '@playwright/test';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

test('Vanilla Code edits, switches syntax and restores authored nodes', async ({page}) => {
    await loadStaticVanillaPackage(page, `
        <form id="code-form"></form>
        <div id="local-code" class="code-block" data-language="javascript">
            <select class="code-lang-select" aria-label="Syntax"><option value="javascript">JavaScript</option><option value="css">CSS</option></select>
            <textarea class="code-textarea" form="code-form">let a = 1;</textarea>
            <output id="code-event"></output>
        </div>`);
    await page.evaluate(() => {
        const root = document.getElementById('local-code')!;
        root.addEventListener('lyco:code-change', event => {
            document.getElementById('code-event')!.textContent = (event as CustomEvent<{code: string}>).detail.code;
        });
    });
    const root = page.locator('#local-code');
    const editor = root.getByRole('textbox', {name: 'Code editor'});
    await editor.fill('h1 { color: red; }');
    await root.getByRole('combobox', {name: 'Syntax'}).selectOption('css');
    await expect(root.locator('.shiki code')).toHaveText('h1 { color: red; }', {timeout: 15000});
    await expect(root).toHaveAttribute('data-language', 'css');
    await expect(root.locator('#code-event')).toHaveText('h1 { color: red; }');
    await page.locator('#code-form').evaluate((form: HTMLFormElement) => form.reset());
    await expect(root.locator('.code-highlight code')).toHaveText('let a = 1;');
    await expect(editor).toHaveValue('let a = 1;');
    await page.evaluate(async (source: string) => (await import(source)).destroyLycoUI(), '/dist/vanilla.es.js');
    await expect(root.locator(':scope > textarea')).toHaveValue('let a = 1;');
    await expect(root.locator('.code-body')).toHaveCount(0);
});
