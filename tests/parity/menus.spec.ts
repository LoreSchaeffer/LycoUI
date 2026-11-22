import {expect, test, type Page} from '@playwright/test';

test.use({hasTouch: true});

async function mountMenu(page: Page, type: 'context-menu' | 'dropdown', stack: 'React' | 'Vanilla') {
    await page.goto('/');
    await page.evaluate(({type, stack}) => {
        const actionClass = type === 'context-menu' ? 'context-menu-item' : 'dropdown-item';
        const surfaceClass = type === 'context-menu' ? 'context-menu' : 'dropdown-menu';
        const nestedClass = type === 'context-menu' ? 'context-menu' : 'dropdown-submenu-content';
        const container = document.createElement('div');
        container.id = 'react-menu-host';
        container.style.cssText = 'position:fixed;right:12px;bottom:12px';
        document.body.append(container);
        if (stack === 'Vanilla') {
            container.innerHTML = `
                <button type="button" data-lyco-toggle="${type}" data-lyco-target="#menu-popup">Menu trigger</button>
                <button type="button">After trigger</button>
                <template id="menu-popup"><div class="${surfaceClass}" role="menu">
                    <button type="button" class="${actionClass}" role="menuitem">First</button>
                    <button type="button" class="${actionClass}" role="menuitem" disabled>Disabled</button>
                    <button type="button" class="${actionClass}" role="menuitem" data-lyco-submenu="#nested-popup">More</button>
                    <template id="nested-popup"><div class="${nestedClass}" role="menu"><button type="button" class="${actionClass}" role="menuitem">Nested action</button></div></template>
                    ${Array.from({length: 20}, (_, index) => `<button type="button" class="${actionClass}" role="menuitem">Action ${index + 1}</button>`).join('')}
                </div></template>`;
            window.lycoHarness!.init();
        }
    }, {type, stack});
    if (stack === 'React') await page.evaluate(async ({url, type}) => (await import(url)).mountMenu(type), {url: '/menus.tsx', type});
}

for (const stack of ['React', 'Vanilla'] as const) {
    for (const type of ['context-menu', 'dropdown'] as const) {
        test(`${stack} ${type} clamps at viewport edges and supports nested touch and keyboard navigation`, async ({page}) => {
            await page.setViewportSize({width: 568, height: 320});
            await mountMenu(page, type, stack);
            const trigger = page.getByRole('button', {name: 'Menu trigger'});
            await trigger.press(type === 'context-menu' ? 'Shift+F10' : 'ArrowDown');
            const menu = page.getByRole('menu').first();
            await expect(page.getByRole('menuitem', {name: 'First'})).toBeFocused();
            const bounds = (await menu.boundingBox())!;
            expect(bounds.x).toBeGreaterThanOrEqual(7);
            expect(bounds.y).toBeGreaterThanOrEqual(7);
            expect(bounds.x + bounds.width).toBeLessThanOrEqual(561);
            expect(bounds.y + bounds.height).toBeLessThanOrEqual(313);
            expect(await menu.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
            await page.keyboard.press('ArrowDown');
            const more = page.getByRole('menuitem', {name: 'More'});
            await expect(more).toBeFocused();
            await more.tap();
            await expect(page.getByRole('menuitem', {name: 'Nested action'})).toBeFocused();
            const nested = (await page.getByRole('menu').nth(1).boundingBox())!;
            expect(nested.x).toBeLessThan(bounds.x);
            expect(nested.x).toBeGreaterThanOrEqual(7);
            await page.keyboard.press('Escape');
            await expect(more).toBeFocused();
            await page.keyboard.press('ArrowRight');
            await expect(page.getByRole('menuitem', {name: 'Nested action'})).toBeFocused();
            await page.keyboard.press('ArrowLeft');
            await expect(more).toBeFocused();
            await page.keyboard.press('Tab');
            await expect(page.getByRole('button', {name: 'After trigger'})).toBeFocused();
            await expect(menu).toHaveCount(0);
        });
    }
}
