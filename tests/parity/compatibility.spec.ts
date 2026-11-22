import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import postcss from 'postcss';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

test('the built dialog keeps focus inside when the platform has no showModal', async ({page}, info) => {
    await page.addInitScript(() => {
        Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {value: undefined, configurable: true});
    });
    await loadStaticVanillaPackage(page, `
        <button type="button" id="opener" data-lyco-toggle="modal" data-lyco-target="#fallback-dialog">Open fallback</button>
        <button type="button" id="outside">Outside</button>
        <dialog class="modal" id="fallback-dialog" aria-label="Fallback dialog" tabindex="-1">
          <div class="modal-dialog"><div class="modal-content">
            <input type="hidden">
            <div hidden><button type="button">Unavailable</button></div>
            <button type="button">First action</button>
            <button type="button" data-lyco-dismiss="modal">Last action</button>
          </div></div>
        </dialog>`);
    const opener = page.getByRole('button', {name: 'Open fallback'});
    if (info.project.use.hasTouch) await opener.tap();
    else await opener.click();
    const dialog = page.getByRole('dialog', {name: 'Fallback dialog'});
    const first = dialog.getByRole('button', {name: 'First action'});
    const last = dialog.getByRole('button', {name: 'Last action'});
    await expect(first).toBeFocused();
    await last.focus();
    await last.press('Tab');
    await expect(first).toBeFocused();
    await page.locator('#outside').focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});

test('the HTML date picker still commits without a native date field', async ({page}, info) => {
    await page.addInitScript(() => {
        const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type')!;
        Object.defineProperty(HTMLInputElement.prototype, 'type', {
            ...descriptor,
            get() {
                const type = descriptor.get!.call(this);
                return type === 'date' ? 'text' : type;
            },
        });
    });
    await loadStaticVanillaPackage(page, `<form id="booking"><label for="date">Booking date</label>
        <input id="date" name="date" type="date" value="2026-08-13" data-lyco-datepicker>
    </form>`);
    const field = page.locator('#date');
    await expect(field).toHaveAttribute('aria-haspopup', 'dialog');
    if (info.project.use.hasTouch) await field.tap();
    else await field.click();
    const day = page.getByRole('dialog').getByRole('gridcell', {name: '14', exact: true});
    if (info.project.use.hasTouch) await day.tap();
    else await day.click();
    await expect(field).toHaveValue('2026-08-14');
    expect(await page.locator('#booking').evaluate((form: HTMLFormElement) => new FormData(form).get('date'))).toBe('2026-08-14');
});

test('both carousels remain usable without ResizeObserver or inert', async ({page}) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'ResizeObserver', {value: undefined, configurable: true});
        Reflect.deleteProperty(HTMLElement.prototype, 'inert');
    });
    await page.goto('/');
    await page.evaluate(async (file: string) => (await import(file)).mountCarousels(), '/compatibility.tsx');
    for (const name of ['React carousel', 'HTML carousel']) {
        const carousel = page.getByRole('region', {name});
        const cloneActions = carousel.locator('.carousel-slide[inert] button');
        await expect(cloneActions).toHaveCount(2);
        for (const action of await cloneActions.all()) await expect(action).toHaveAttribute('tabindex', '-1');
        await expect(carousel.getByRole('button', {name: 'Edit first', exact: true})).toBeVisible();
        await expect(carousel.getByRole('button', {name: 'Next slide'})).toBeEnabled();
    }
});

test('the built stylesheet provides usable themed colors without color-mix', async ({page}) => {
    const css = readFileSync(new URL('../../packages/core/dist/lyco-ui.css', import.meta.url), 'utf8');
    const fallback = postcss.parse(css);
    fallback.walkAtRules('supports', rule => {
        if (rule.params.includes('color-mix(')) rule.remove();
    });
    fallback.walkDecls(decl => {
        if (decl.value.includes('color-mix(')) decl.remove();
    });
    await loadStaticVanillaPackage(page, `
        <p id="dim" style="background: var(--color-secondary-dim)">Secondary</p>
        <p id="active" style="background: var(--surface-active)">Active</p>`, fallback.toString());
    const computed = async () => Promise.all(['#dim', '#active'].map(selector =>
        page.locator(selector).evaluate(element => getComputedStyle(element).backgroundColor)));
    const slate = await computed();
    expect(slate.every(color => color !== 'rgba(0, 0, 0, 0)')).toBe(true);
    await page.evaluate(() => document.documentElement.dataset.theme = 'gray');
    const gray = await computed();
    expect(gray[0]).not.toBe(slate[0]);
    expect(gray[1]).not.toBe(slate[1]);
});
