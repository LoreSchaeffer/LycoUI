import {readFileSync} from 'node:fs';
import {expect, test, type Locator, type Page} from '@playwright/test';

async function mount(page: Page, markup: string) {
    await page.goto('/');
    await page.evaluate((html) => {
        document.body.insertAdjacentHTML('beforeend', html);
        window.lycoHarness!.init();
    }, markup);
    await page.evaluate(async (url) => { await import(url); }, '/form-component-contracts.tsx');
}

async function readProgress(input: Locator) {
    return input.evaluate(element => element.parentElement!.style.getPropertyValue('--range-progress'));
}

test('React and Vanilla Range match the native midpoint, maximum of zero and collapsed bounds', async ({page}) => {
    await mount(page, `
        <input class="range-custom" id="html-range" type="range">
        <form id="html-range-form"><button type="reset">Reset html range</button></form>
        <input class="range-custom" id="html-zero-range" form="html-range-form" type="range" min="-10" max="0" value="-5">
        <input class="range-custom" id="html-collapsed-range" type="range" min="0" max="0" value="0">
    `);
    for (const surface of ['react', 'html']) {
        const midpoint = page.locator(`#${surface}-range`);
        await expect(midpoint).toHaveValue('50');
        await expect(midpoint).toHaveAttribute('aria-valuenow', '50');
        expect(await readProgress(midpoint)).toBe('50%');

        const zeroMax = page.locator(`#${surface}-zero-range`);
        await expect(zeroMax).toHaveAttribute('aria-valuemax', '0');
        expect(await readProgress(zeroMax)).toBe('50%');
        await zeroMax.press('End');
        await expect(zeroMax).toHaveValue('0');
        await expect(zeroMax).toHaveAttribute('aria-valuenow', '0');
        expect(await readProgress(zeroMax)).toBe('100%');
        await page.getByRole('button', {name: `Reset ${surface} range`}).click();
        await expect(zeroMax).toHaveValue('-5');
        await expect(zeroMax).toHaveAttribute('aria-valuenow', '-5');
        expect(await readProgress(zeroMax)).toBe('50%');

        const collapsed = page.locator(`#${surface}-collapsed-range`);
        await expect(collapsed).toHaveValue('0');
        expect(await readProgress(collapsed)).toBe('0%');
    }
});

async function dropFiles(input: Locator, readOnly = false) {
    await input.evaluate((element: HTMLInputElement, forceReadOnly) => {
        if (forceReadOnly) {
            const nativeFiles = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
            Object.defineProperty(element, 'files', {
                get: () => nativeFiles?.get?.call(element),
                set() { throw new TypeError('Read-only files'); },
            });
        }
        const transfer = new DataTransfer();
        transfer.items.add(new File(['rejected'], 'readme.txt', {type: 'text/plain'}));
        transfer.items.add(new File(['accepted'], 'drop.PNG', {type: 'image/png'}));
        transfer.items.add(new File(['extra'], 'extra.png', {type: 'image/png'}));
        element.parentElement!.dispatchEvent(new DragEvent('drop', {dataTransfer: transfer, bubbles: true, cancelable: true}));
    }, readOnly);
}

test('React and Vanilla FileUpload emit a single picker or drop selection and retain a read-only fallback', async ({page}) => {
    await mount(page, `
        <fieldset id="html-file-fieldset">
            <label class="fileupload" data-lyco-file-upload tabindex="0">
                <input class="fileupload-input" id="html-file" type="file" accept=".png"> Select a file
            </label>
        </fieldset>
        <output data-testid="html-files"></output>
        <output data-testid="html-file-changes">0</output>
    `);
    const native = page.locator('#html-file');
    await native.evaluate((element: HTMLInputElement) => {
        const selections = document.querySelector('[data-testid="html-files"]')!;
        const changes = document.querySelector('[data-testid="html-file-changes"]')!;
        element.parentElement!.addEventListener('lyco:file-upload', event => {
            const {files, source, inputSynced} = (event as CustomEvent<{files: File[]; source: string; inputSynced: boolean}>).detail;
            const value = `${source}:${files.map(file => file.name).join(',')}:${inputSynced}`;
            selections.textContent = [selections.textContent, value].filter(Boolean).join('|');
        });
        element.addEventListener('change', () => { changes.textContent = String(Number(changes.textContent) + 1); });
    });
    for (const surface of ['react', 'html']) {
        const input = page.locator(`#${surface}-file`);
        await input.setInputFiles({name: 'picker.png', mimeType: 'image/png', buffer: Buffer.from('png')});
        await dropFiles(input);
        await expect(page.getByTestId(`${surface}-file-changes`)).toHaveText('2');
        expect(await input.evaluate((element: HTMLInputElement) => Array.from(element.files ?? [], file => file.name))).toEqual(['drop.PNG']);
        await dropFiles(input, true);
        await expect(page.getByTestId(`${surface}-file-changes`)).toHaveText('2');
        await page.locator(`#${surface}-file-fieldset`).evaluate((element: HTMLFieldSetElement) => { element.disabled = true; });
        await expect(input).toBeDisabled();
        await dropFiles(input);
    }
    await expect(page.getByTestId('react-files')).toHaveText('picker:picker.png|drop:drop.PNG|drop:drop.PNG');
    await expect(page.getByTestId('html-files')).toHaveText('picker:picker.png:true|drop:drop.PNG:true|drop:drop.PNG:false');
});

test('the documented Vanilla loading button and React loading button are skipped in a form', async ({page}) => {
    const source = readFileSync(new URL('../../packages/docs/src/pages/components/Button/examples/StatesExample.tsx', import.meta.url), 'utf8');
    const markup = source.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
    if (!markup) throw new Error('The button states example has no HTML snippet');
    await mount(page, `<form id="html-form" aria-label="Vanilla form">
        <div role="group" class="btn-group" aria-label="Vanilla actions">
            <button type="button">Before Vanilla loading</button>
            ${markup}
            <button type="submit">Submit Vanilla</button>
        </div>
    </form>
    <output data-testid="html-submits">0</output>`);
    await page.locator('#html-form').evaluate((form: HTMLFormElement) => {
        const loading = form.querySelector<HTMLButtonElement>('.btn-loading')!;
        loading.type = 'submit';
        form.querySelector<HTMLButtonElement>('.btn-outline')!.remove();
        form.querySelector<HTMLButtonElement>('.btn-ghost')!.remove();
        form.addEventListener('submit', event => {
            event.preventDefault();
            const count = document.querySelector('[data-testid="html-submits"]')!;
            count.textContent = String(Number(count.textContent) + 1);
        });
    });
    for (const label of ['React', 'Vanilla']) {
        const loading = page.getByRole('button', {name: label === 'React' ? 'Saving React' : 'Loading', exact: true});
        await expect(loading).toBeDisabled();
        await expect(loading).toHaveAttribute('aria-busy', 'true');
        await expect(loading.locator('.btn-spinner')).toHaveAttribute('aria-hidden', 'true');
        await page.getByRole('button', {name: `Before ${label} loading`}).focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', {name: `Submit ${label}`})).toBeFocused();
        const submits = page.getByTestId(label === 'React' ? 'react-submits' : 'html-submits');
        await expect(submits).toHaveText('0');
        await page.keyboard.press('Enter');
        await expect(submits).toHaveText('1');
    }
});
