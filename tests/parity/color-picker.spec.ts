import {expect, test, type Page} from '@playwright/test';

test.use({hasTouch: true});

async function mountColorPicker(page: Page, stack: 'React' | 'Vanilla', options: {compact?: boolean; swatches?: string[]; fieldset?: boolean; modal?: boolean} = {}) {
    await page.goto('/');
    if (stack === 'React') {
        await page.evaluate(async ({url, options}) => (await import(url)).mountColorPicker(options), {url: '/color-picker.tsx', options});
    } else {
        await page.evaluate(({compact, swatches, fieldset, modal}) => {
            document.body.insertAdjacentHTML('beforeend',
                '<form id="color-picker-test"><label id="color-label">Brand color ' +
                '<input id="color-source" name="brand" type="color" value="#112233" data-lyco-colorpicker></label></form>');
            const input = document.querySelector('#color-source')!;
            if (fieldset) {
                const group = document.createElement('fieldset');
                const label = input.closest('label')!;
                label.before(group);
                group.append(label);
            }
            if (compact) input.setAttribute('data-lyco-compact', '');
            if (swatches) input.setAttribute('data-lyco-swatches', swatches.join(','));
            const dialog = modal ? document.createElement('dialog') : null;
            if (dialog) {
                dialog.setAttribute('aria-label', 'Color settings');
                document.body.append(dialog);
                dialog.append(input.closest('form')!);
            }
            window.lycoHarness!.init();
            dialog?.showModal();
        }, options);
    }
}

for (const stack of ['React', 'Vanilla'] as const) {
    test(`${stack} ColorPicker keeps text editing reachable alongside the native picker`, async ({page}) => {
        await page.setViewportSize({width: 1024, height: 680});
        await mountColorPicker(page, stack);
        const editor = page.getByRole('textbox', {name: 'Color value'});
        await editor.click();
        await expect(editor).toBeFocused();
        await page.setViewportSize({width: 320, height: 480});
        await editor.blur();
        await editor.tap();
        await expect(editor).toBeFocused();
        await editor.fill('rgb(1, 2, 3)');
        await editor.press('Enter');
        await expect(editor).toHaveValue('#010203');
    });

    test(`${stack} compact ColorPicker exposes a named palette and restores focus`, async ({page}) => {
        await page.setViewportSize({width: 320, height: 480});
        await mountColorPicker(page, stack, {compact: true, swatches: ['#112233', '#AABBCC'], modal: true});
        const trigger = page.getByRole('button', {name: 'Brand color'});
        await trigger.press('Enter');
        const dialog = page.getByRole('dialog', {name: 'Brand color'});
        const initial = dialog.getByRole('button', {name: 'Select #112233'});
        const next = dialog.getByRole('button', {name: 'Select #AABBCC'});
        await expect(initial).toBeFocused();
        await expect(initial).toHaveAttribute('aria-pressed', 'true');
        await next.press('Enter');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.press('Space');
        await expect(next).toHaveAttribute('aria-pressed', 'true');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();

        if (stack === 'Vanilla') {
            const form = page.locator('#color-picker-test');
            expect(await form.evaluate((element: HTMLFormElement) => new FormData(element).get('brand')))
                .toMatch(/^#aabbcc$/i);
            const source = page.locator('#color-source');
            await trigger.press('Enter');
            await form.evaluate((element: HTMLFormElement) => element.reset());
            await expect(dialog).toBeHidden();
            await expect(trigger).toBeFocused();
            await expect(source).toHaveValue(/^#112233$/i);
            expect(await page.locator('#color-label').evaluate((label: HTMLLabelElement) => label.control?.id)).toBe('color-source');
            await page.evaluate(() => window.lycoHarness!.destroy());
            await expect(form.locator('.color-picker')).toHaveCount(0);
            await expect(source).toHaveAttribute('type', 'color');
        }
    });

    test(`${stack} compact ColorPicker falls back when the native control is unavailable`, async ({page}) => {
        await page.addInitScript(() => {
            const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type')!;
            Object.defineProperty(HTMLInputElement.prototype, 'type', {
                ...descriptor,
                get() {
                    const type = descriptor.get!.call(this);
                    return type === 'color' ? 'text' : type;
                },
            });
        });
        await mountColorPicker(page, stack, {compact: true, fieldset: true});
        const trigger = page.getByRole('button', {name: 'Brand color'});
        await trigger.press('Enter');
        const editor = page.getByRole('dialog').getByRole('textbox', {name: 'Color value'});
        await expect(editor).toBeFocused();
        await editor.fill('rgb(153, 102, 51)');
        await editor.press('Enter');
        await expect(editor).toHaveValue('#996633');
        await editor.press('Escape');
        await expect(trigger).toBeFocused();
        await trigger.press('Enter');
        await expect(editor).toBeFocused();
        await page.locator('#color-picker-test fieldset').evaluate((element: HTMLFieldSetElement) => { element.disabled = true; });
        await expect(editor).toBeHidden();
        await expect(trigger).toBeDisabled();
    });
}
