import {expect, test, type Locator} from '@playwright/test';

async function hasNoHorizontalOverflow(element: Locator) {
    await expect.poll(() => element.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
}

test('button groups, standalone grids and nested grids fit in both stacks', async ({page}) => {
    await page.setViewportSize({width: 320, height: 600});
    await page.goto('/p2-layout.html');

    for (const stack of ['html', 'react']) {
        const panel = page.locator(`#${stack}-layout`);
        const group = panel.getByRole('group');
        const first = group.getByRole('button', {name: 'Previous record'});
        const middle = group.getByRole('button', {name: 'Save changes'});
        const last = group.getByRole('button', {name: 'Publish record'});
        await expect(group).toHaveCSS('flex-direction', 'column');
        await expect(first).toHaveCSS('border-bottom-left-radius', '0px');
        await expect(last).not.toHaveCSS('border-bottom-left-radius', '0px');
        await first.focus();
        await page.keyboard.press('Tab');
        await expect(middle).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(last).toBeFocused();
        await hasNoHorizontalOverflow(panel);
        const row = panel.getByTestId('grid');
        const nested = panel.getByTestId('nested');
        await expect(row).toHaveCSS('column-gap', '16px');
        await hasNoHorizontalOverflow(row);
        await hasNoHorizontalOverflow(nested);
        await expect(nested).toHaveCSS('column-gap', '16px');
        const boxes = await row.locator(':scope > .col').evaluateAll(columns => columns.map(column => column.getBoundingClientRect().top));
        expect(boxes[0]).toBe(boxes[1]);
    }
    await hasNoHorizontalOverflow(page.locator('html'));
    for (const viewport of [
        {width: 320, height: 568},
        {width: 568, height: 320},
        {width: 720, height: 450},
        {width: 1024, height: 768},
        {width: 1440, height: 900},
    ]) {
        await page.setViewportSize(viewport);
        await hasNoHorizontalOverflow(page.locator('html'));
    }
    for (const group of await page.getByRole('group').all()) await expect(group).toHaveCSS('flex-direction', 'row');
});

test('logical end alignment mirrors the source and rendered timeline in RTL', async ({page}) => {
    await page.goto('/p2-layout.html');
    for (const direction of ['ltr', 'rtl']) {
        await page.locator('html').evaluate((element, side) => element.setAttribute('dir', side), direction);
        for (const stack of ['html', 'react']) {
            const item = page.locator(`#${stack}-layout .timeline-item`).first();
            await expect(item).toHaveCSS('flex-direction', 'row-reverse');
            const icon = (await item.locator('.timeline-icon').boundingBox())!;
            const content = (await item.locator('.timeline-content').boundingBox())!;
            const physicalEnd = direction === 'ltr' ? icon.x > content.x : icon.x < content.x;
            expect(physicalEnd).toBeTruthy();
        }
    }
});

test('the package applies responsive spacing and accessible semantic text in every neutral theme', async ({page}) => {
    await page.setViewportSize({width: 767, height: 600});
    await page.goto('/p2-layout.html');
    const utility = page.getByTestId('utility');
    await expect(utility).toHaveCSS('gap', '0px');
    await page.setViewportSize({width: 768, height: 600});
    await expect(utility).toHaveCSS('gap', '16px');
    await expect(utility).toHaveCSS('padding', '0px');
    await page.setViewportSize({width: 1536, height: 600});
    await expect(utility).toHaveCSS('padding', '32px');

    for (const theme of ['slate', 'gray', 'zinc']) {
        await page.locator('html').evaluate((element, name) => element.dataset.theme = name, theme);
        const results = await page.getByTestId('semantic-colors').locator('span').evaluateAll(items => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d', {willReadFrequently: true})!;
            const luminance = (color: string) => {
                context.fillStyle = color;
                context.fillRect(0, 0, 1, 1);
                const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value / 255);
                return channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
                    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
            };
            return items.map(item => {
                const foreground = luminance(getComputedStyle(item).color);
                const background = luminance(getComputedStyle(item.parentElement!).backgroundColor);
                return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
            });
        });
        for (const contrast of results) expect(contrast).toBeGreaterThanOrEqual(4.5);
    }
});

test.describe('compact controls on coarse pointers', () => {
    test.use({hasTouch: true, viewport: {width: 568, height: 320}});

    test('touch targets grow while the surrounding layout stays contained', async ({page}) => {
        await page.goto('/p2-layout.html');
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBeTruthy();
        for (const selector of ['#html-layout .btn', '#react-layout .btn', '.input-field', '.navbar-toggle', '.sidebar-link', '.datepicker-input']) {
            const control = page.locator(selector).first();
            await expect(control).toBeVisible();
            const bounds = (await control.boundingBox())!;
            expect(bounds.height).toBeGreaterThanOrEqual(44);
        }
        await hasNoHorizontalOverflow(page.locator('html'));
    });
});

const docsOrigin = process.env.LYCO_DOCS_TEST_ORIGIN;

test.describe('live documentation at narrow and wide widths', () => {
    test.skip(!docsOrigin, 'Uses the actual documentation server');

    for (const example of [
        {path: 'components/navbar', title: 'Layout Configurations', width: 1024, height: 600},
        {path: 'components/navbar', title: 'Layout Configurations', width: 2560, height: 700},
        {path: 'components/code', title: 'Inline Code', width: 320, height: 600},
        {path: 'components/contextmenu', title: 'Provider Setup', width: 568, height: 320},
        {path: 'components/table', title: 'Data Table with Users', width: 320, height: 600},
        {path: 'components/select', title: 'Option Variants', width: 320, height: 600},
        {path: 'components/tooltip', title: 'Tooltip Examples & Directions', width: 320, height: 600},
        {path: 'grid', title: 'Responsive classes', width: 320, height: 600},
    ]) {
        test(`${example.title} stays contained at ${example.width} px`, async ({page}) => {
            await page.setViewportSize({width: example.width, height: example.height});
            await page.goto(new URL(`/docs/${example.path}`, docsOrigin).href);
            const panel = page.locator('.docs-code-example').filter({has: page.getByRole('heading', {name: example.title, exact: true})});
            const reactPreview = panel.locator('.docs-code-example__preview');
            await expect(reactPreview).toBeVisible();
            await hasNoHorizontalOverflow(reactPreview);
            if (example.path === 'components/navbar') {
                await hasNoHorizontalOverflow(reactPreview.locator('.navbar').first());
            }
            await panel.getByRole('tab', {name: 'HTML'}).click();
            const frame = panel.frameLocator(`iframe[title="${example.title} HTML preview"]`);
            await expect(frame.locator('html')).toHaveAttribute('data-lyco-preview', 'ready');
            await hasNoHorizontalOverflow(frame.locator('html'));
            if (example.path === 'components/navbar') {
                const nav = frame.locator('.navbar').first();
                const toggle = nav.locator('.navbar-toggle');
                if (await toggle.isVisible()) await toggle.click();
                await nav.getByRole('button', {name: 'Profile'}).click();
                await expect(nav.getByText('Account Details')).toBeVisible();
                await hasNoHorizontalOverflow(nav);
            }
            if (example.path === 'components/table') {
                const scroller = frame.locator('.table-responsive');
                await expect(scroller).toHaveCSS('overflow-x', 'auto');
                expect(await scroller.evaluate(node => node.scrollWidth)).toBeGreaterThan(await scroller.evaluate(node => node.clientWidth));
            }
            if (example.path === 'components/select') {
                const trigger = frame.locator('.select-trigger').first();
                await trigger.click();
                await expect(frame.getByRole('option', {name: 'Published (Success)'})).toBeVisible();
                await hasNoHorizontalOverflow(frame.locator('html'));
            }
            if (example.path === 'components/tooltip') {
                await frame.getByRole('button', {name: 'Settings'}).focus();
                await expect(frame.getByRole('tooltip')).toHaveText('Manage account settings');
                await hasNoHorizontalOverflow(frame.locator('html'));
            }
        });
    }
});
