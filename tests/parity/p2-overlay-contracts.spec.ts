import {expect, test, type Locator} from '@playwright/test';

const openFixture = (page: import('@playwright/test').Page) => page.goto('/p2-overlays.html');

async function expectInsideViewport(locator: Locator) {
    const visible = await locator.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= window.innerWidth + 1
            && rect.top >= 0 && rect.bottom <= window.innerHeight + 1;
    });
    expect(visible).toBe(true);
}

test('both tooltips wrap inside a 320px viewport and describe the trigger until Escape', async ({page}) => {
    await page.setViewportSize({width: 320, height: 580});
    await openFixture(page);
    for (const stack of ['react', 'vanilla']) {
        const trigger = page.locator(`#tooltip-${stack}`);
        await trigger.focus();
        const tooltip = page.getByRole('tooltip');
        await expect(tooltip).toBeVisible();
        const id = await tooltip.getAttribute('id');
        expect((await trigger.getAttribute('aria-describedby'))?.split(/\s+/)).toEqual([`${stack}-description`, id]);
        await expect(tooltip).toHaveCSS('overflow-wrap', 'anywhere');
        await expectInsideViewport(tooltip);
        await page.keyboard.press('Escape');
        await expect(tooltip).toHaveCount(0);
        await expect(trigger).toHaveAttribute('aria-describedby', `${stack}-description`);
        await expect(trigger).toBeFocused();
    }
});

test('closed accordion content and nested tabs follow keyboard focus boundaries', async ({page}) => {
    await openFixture(page);
    const accordion = page.getByRole('button', {name: 'Overview'});
    await accordion.focus();
    await page.keyboard.press('Tab');
    const outerFirst = page.getByRole('tab', {name: 'Outer first'});
    await expect(outerFirst).toBeFocused();
    await accordion.click();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', {name: 'Hidden action'})).toBeFocused();
    const inner = page.getByRole('tab', {name: 'Inner first'});
    await inner.focus();
    await inner.press('ArrowRight');
    await expect(page.getByRole('tab', {name: 'Inner last'})).toBeFocused();
    await expect(outerFirst).toHaveAttribute('aria-selected', 'true');
    await inner.press('End');
    await expect(page.getByRole('tab', {name: 'Inner last'})).toHaveAttribute('tabindex', '0');
});

test('Escape closes a nested select before the modal and modal contents scroll in short landscape', async ({page}) => {
    await page.setViewportSize({width: 568, height: 320});
    await openFixture(page);
    const opener = page.getByRole('button', {name: 'Open overlay modal'});
    await opener.click();
    const modal = page.getByRole('dialog', {name: 'Overlay modal'});
    await expect(modal).toBeVisible();
    const select = modal.getByRole('combobox', {name: 'Dialog choices'});
    await select.click();
    const choices = modal.getByRole('listbox');
    await expect(choices).toBeVisible();
    await expectInsideViewport(choices);
    expect(await modal.locator('.modal-body').evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    const footer = modal.getByRole('button', {name: 'Dismiss overlay modal'});
    await expectInsideViewport(footer);
    await page.keyboard.press('Escape');
    await expect(choices).toHaveCount(0);
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(opener).toBeFocused();
});

for (const stack of ['HTML', 'React']) {
    test(`${stack} toast stacks remain scrollable at 320px and announce each item once`, async ({page}) => {
        await page.setViewportSize({width: 320, height: 365});
        await page.emulateMedia({reducedMotion: 'reduce'});
        await openFixture(page);
        await page.getByRole('button', {name: `Show ${stack} toasts`}).click();
        for (const name of ['Notifications', 'Snackbars']) {
            const region = page.getByRole('region', {name}).filter({has: page.getByRole('status')});
            await expect(region.getByRole('status')).toHaveCount(5);
            await expect(region).not.toHaveAttribute('aria-live', /./);
            expect(await region.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
            await expectInsideViewport(region);
            expect(await region.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
        }
    });
}
