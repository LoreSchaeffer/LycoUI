import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

async function loadVanillaPackage(page: Page, exampleFile = 'Modal/examples/BasicExample.tsx') {
    const docs = readFileSync(new URL('../../packages/docs/src/pages/components/' + exampleFile, import.meta.url), 'utf8');
    const example = docs.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
    if (example === undefined) throw new Error(exampleFile + ' is missing its Vanilla snippet');

    await loadStaticVanillaPackage(page, example);
}

test('the static Vanilla package highlights the documented editor and falls back to legible text', async ({page}) => {
    await loadVanillaPackage(page, 'Code/examples/EditableExample.tsx');
    const root = page.locator('.code-block');
    const editor = root.getByRole('textbox', {name: 'Code editor'});
    const pre = root.locator('.code-highlight pre');
    await expect(pre).toContainText('interface User');
    await expect(root.locator('.code-body')).toHaveClass(/is-highlighted/, {timeout: 15000});
    await editor.fill('const answer: number = 42;');
    await expect(root.locator('.shiki code')).toHaveText('const answer: number = 42;', {timeout: 15000});
    await root.evaluate(element => {
        element.setAttribute('data-language', 'lyco-unsupported-example');
    });
    await expect(root.locator('.code-body')).not.toHaveClass(/is-highlighted/);
    await expect(editor).toHaveValue('const answer: number = 42;');
    expect(await editor.evaluate(element => getComputedStyle(element).color)).not.toBe('rgba(0, 0, 0, 0)');
});

test('the static package enhances the documented ColorPicker examples', async ({page}) => {
    await loadVanillaPackage(page, 'ColorPicker/examples/BasicExample.tsx');
    await expect(page.locator('.color-picker #accent-color')).toHaveValue('#3366cc');

    await loadVanillaPackage(page, 'ColorPicker/examples/PredefinedSwatchesExample.tsx');
    await page.locator('.color-picker-trigger').click();
    await page.locator('button[data-color="#FCA311"]').click();
    await expect(page.locator('#brand-color')).toHaveValue('#fca311');

    await loadVanillaPackage(page, 'ColorPicker/examples/CompactExample.tsx');
    await expect(page.locator('.color-picker.is-compact')).toHaveCount(1);
    await expect(page.locator('input[name="highlight"]')).toHaveValue('#e11d48');
});

for (const stack of ['React', 'Vanilla']) {
    test(`the built ${stack} package renders and opens the documented Modal`, async ({page}) => {
        if (stack === 'React') await page.goto('/package-react.html');
        else await loadVanillaPackage(page);

        const trigger = page.getByRole('button', {name: 'Edit Profile'});
        await expect(trigger).toHaveCSS('display', 'inline-flex');
        const scrollBefore = await page.evaluate(() => document.body.style.overflow);
        await trigger.click();

        const dialog = page.getByRole('dialog', {name: 'Edit Profile'});
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveCSS('position', 'fixed');
        await expect(dialog.getByRole('button', {name: 'Close', exact: true})).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(scrollBefore);
    });
}
