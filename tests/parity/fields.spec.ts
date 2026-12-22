import {expect, test} from '@playwright/test';

const viewports = [
    {name: 'portrait', width: 390, height: 844},
    {name: 'landscape', width: 844, height: 390},
];

for (const {name, width, height} of viewports) {
    for (const stack of ['react', 'vanilla']) {
        test(`${stack} form control keyboard, accessibility and submission contracts in ${name}`, async ({page}) => {
            await page.setViewportSize({width, height});
            await page.goto('/form-controls.html');
            const form = page.locator(`#${stack}-form`);
            const readOnly = form.getByRole('spinbutton', {name: 'Readonly count'});
            const loading = form.getByRole('textbox', {name: 'Search'});
            const textarea = form.getByRole('textbox', {name: 'Biography'});
            const checkbox = form.getByRole('checkbox', {name: 'Select all'});
            const formData = () => form.evaluate(node => [...new FormData(node as HTMLFormElement).entries()]);

            await expect(readOnly).toHaveAttribute('readonly', '');
            await readOnly.focus();
            await expect(readOnly).toBeFocused();
            await readOnly.press('ArrowUp');
            await readOnly.press('7');
            await expect(readOnly).toHaveValue('3');
            await expect(form.locator('.input-step-buttons')).toHaveCount(0);
            expect(await formData()).toContainEqual(['count', '3']);

            await expect(loading).toBeDisabled();
            await expect(loading).toHaveAttribute('aria-busy', 'true');
            await expect(form.locator('.input-icon-start').getByRole('status', {name: 'Loading'})).toBeVisible();
            expect(await formData()).not.toContainEqual(['query', 'Ada']);
            await form.getByRole('button', {name: 'Finish search'}).click();
            await expect(loading).toBeEditable();
            await expect(loading).toHaveValue('Ada');
            expect(await formData()).toContainEqual(['query', 'Ada']);

            await expect(textarea).toHaveAccessibleDescription('Provide a biography.');
            await expect(form.locator('.textarea-resize-vertical')).toHaveCSS('resize', 'vertical');
            await textarea.focus();
            await textarea.press('Tab');
            await expect(textarea).not.toHaveAttribute('aria-invalid', 'true');
            await expect(form.getByRole('alert')).toHaveCount(0);
            await textarea.fill('Draft');
            await textarea.fill('');
            await textarea.press('Tab');
            await expect(textarea).toHaveAttribute('aria-invalid', 'true');
            await expect(textarea).toHaveAttribute('aria-describedby', `${stack}-hint ${stack}-bio-message`);
            await expect(form.getByRole('alert')).toBeVisible();
            await textarea.fill('A biographical note');
            await expect(textarea).toHaveAccessibleDescription('Provide a biography.');

            await expect(checkbox).toBeChecked({indeterminate: true});
            await expect(checkbox).toMatchAriaSnapshot('- checkbox "Select all" [checked=mixed]');
            await checkbox.focus();
            await checkbox.press('Space');
            await expect(checkbox).toBeChecked();
            expect(await formData()).toContainEqual(['all', 'on']);
            await form.getByRole('button', {name: 'Reset'}).click();
            await expect(checkbox).toBeChecked({indeterminate: true});
            expect(await formData()).not.toContainEqual(['all', 'on']);
        });
    }
}

test('Vanilla restores authored form controls with their current values on teardown', async ({page}) => {
    await page.goto('/form-controls.html');
    const form = page.locator('#vanilla-form');
    const textarea = form.getByRole('textbox', {name: 'Biography'});
    await textarea.fill('Keep this');
    await form.getByRole('button', {name: 'Remove enhancement'}).click();
    const restored = form.locator('textarea.textarea-custom');
    await expect(restored).toHaveValue('Keep this');
    await expect(restored).toHaveAttribute('aria-describedby', 'vanilla-hint');
    await expect(form.locator('input[name="query"].input-custom')).toBeEditable();
    await expect(form.locator('.input-wrapper, .textarea-wrapper')).toHaveCount(0);
});

test('input validation message expands wrapper height instead of overlapping following fields', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto('/');
    await page.evaluate(() => {
        document.body.insertAdjacentHTML('beforeend', `
            <div style="display: flex; flex-direction: column; gap: 8px; padding: 16px; max-width: 340px;">
                <input
                    id="url-field"
                    class="input-custom"
                    type="url"
                    required
                    placeholder="Paste destination URL (https://...)"
                    data-validation="auto"
                    data-validation-message="Enter a valid HTTP or HTTPS URL (up to 2048 characters)"
                />
                <input
                    id="code-field"
                    class="input-custom"
                    type="text"
                    placeholder="Custom code (optional)"
                />
            </div>
        `);
        window.lycoHarness!.init();
    });

    const urlField = page.locator('#url-field');
    const urlWrapper = urlField.locator('xpath=ancestor::div[contains(@class, "input-wrapper")]');
    const codeWrapper = page.locator('#code-field').locator('xpath=ancestor::div[contains(@class, "input-wrapper")]');

    const initialWrapperBox = await urlWrapper.boundingBox();
    const initialCodeBox = await codeWrapper.boundingBox();
    if (!initialWrapperBox || !initialCodeBox) throw new Error('Expected initial bounding boxes');

    // Focusing and blurring without typing must NOT mark the field invalid
    await urlField.click();
    await page.locator('#code-field').click();
    await expect(urlField).not.toHaveAttribute('aria-invalid', 'true');
    await expect(urlWrapper.locator('.input-message')).toHaveCount(0);

    // Editing to an invalid value and blurring shows the message and pushes the next field down
    await urlField.fill('not-a-url');
    await page.locator('#code-field').click();
    const message = urlWrapper.locator('.input-message-invalid');
    await expect(message).toBeVisible();

    const invalidWrapperBox = await urlWrapper.boundingBox();
    const messageBox = await message.boundingBox();
    const shiftedCodeBox = await codeWrapper.boundingBox();
    if (!invalidWrapperBox || !messageBox || !shiftedCodeBox) throw new Error('Expected invalid bounding boxes');

    expect(invalidWrapperBox.height).toBeGreaterThan(initialWrapperBox.height);
    expect(shiftedCodeBox.y).toBeGreaterThanOrEqual(messageBox.y + messageBox.height);
    expect(shiftedCodeBox.y).toBeGreaterThan(initialCodeBox.y);
});
