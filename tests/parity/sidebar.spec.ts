import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';

function example(name: string): string {
    const source = readFileSync(new URL(`../../packages/docs/src/pages/components/Sidebar/examples/${name}.tsx`, import.meta.url), 'utf8');
    const html = source.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
    if (!html) throw new Error(`Sidebar ${name} has no HTML snippet`);
    return html;
}

async function mount(page: Page, markup: string): Promise<void> {
    await page.goto('/');
    await page.evaluate((html) => {
        document.body.insertAdjacentHTML('beforeend', html);
        window.lycoHarness!.init();
    }, markup);
    await page.evaluate(async (url) => { await import(url); }, '/sidebar.tsx');
}

test('both sidebar overlays exclude closed content, trap focus, scroll internally and restore their toggle', async ({page}) => {
    await page.setViewportSize({width: 667, height: 320});
    await mount(page, `${example('OverlayExample')}<button type="button">After Vanilla drawer</button>`);
    await page.locator('#my-sidebar .sidebar-content').evaluate(content => {
        content.insertAdjacentHTML('beforeend', Array.from({length: 20}, (_, index) =>
            `<p><a href="#my-sidebar">Vanilla link ${index + 1}</a></p>`).join(''));
    });

    for (const surface of ['Vanilla', 'React']) {
        const isVanilla = surface === 'Vanilla';
        const toggle = page.getByRole('button', {name: isVanilla ? 'Open Drawer' : 'Open React drawer', exact: true});
        const panel = page.locator(isVanilla ? '#my-sidebar' : '#react-sidebar');
        await expect(panel).toHaveAttribute('inert', '');
        await toggle.focus();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', {name: `After ${surface} drawer`, exact: true})).toBeFocused();

        await toggle.click();
        const close = panel.getByRole('button', {name: isVanilla ? 'Close drawer' : 'Close React drawer'});
        await expect(close).toBeFocused();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('.sidebar-backdrop.is-open')).toBeVisible();
        await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
        expect(await panel.locator('.sidebar-content').evaluate(content => content.scrollHeight > content.clientHeight)).toBe(true);
        const last = panel.getByRole('link', {name: `${surface} link 20`});
        await page.keyboard.press('Shift+Tab');
        await expect(last).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(panel).toHaveAttribute('inert', '');
        await expect(toggle).toBeFocused();
        await expect(page.locator('.sidebar-backdrop.is-open')).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');

        await toggle.click();
        await page.locator('.sidebar-backdrop.is-open').click({position: {x: 550, y: 20}});
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(toggle).toBeFocused();
    }
});

test.describe('Sidebar mini mode on touch', () => {
    test.use({hasTouch: true, viewport: {width: 375, height: 667}});

    test('tap and Enter open each mini dropdown, with one announced state and Escape focus return', async ({page}) => {
        await mount(page, example('MiniExample'));
        for (const surface of ['Vanilla', 'React']) {
            const isVanilla = surface === 'Vanilla';
            const panel = page.locator(isVanilla ? '#mini-sidebar' : '#react-mini-sidebar');
            const trigger = panel.getByRole('button', {name: isVanilla ? 'Customers' : 'React customers', exact: true});
            const item = panel.getByRole('link', {name: isVanilla ? 'Active Users' : 'React active users', exact: true});
            await expect(trigger).toHaveAttribute('aria-expanded', 'false');
            await expect(item).toHaveCount(0);
            await trigger.tap();
            await expect(trigger).toHaveAttribute('aria-expanded', 'true');
            await expect(item).toBeVisible();
            await item.focus();
            await page.keyboard.press('Escape');
            await expect(trigger).toHaveAttribute('aria-expanded', 'false');
            await expect(trigger).toBeFocused();
            await trigger.press('Enter');
            await expect(trigger).toHaveAttribute('aria-expanded', 'true');
            await trigger.press('Escape');
        }
    });
});

test('both sidebar handles support keyboard bounds and pointer drag beyond the handle', async ({page}) => {
    await mount(page, example('ResizableExample'));
    for (const [id, initial, min, max] of [
        ['resizable-sidebar', 256, 150, 400],
        ['react-resizable-sidebar', 250, 200, 300]
    ] as const) {
        const sidebar = page.locator(`#${id}`);
        const handle = sidebar.getByRole('separator', {name: 'Resize sidebar'});
        await expect(handle).toHaveAttribute('aria-valuenow', String(initial));
        await handle.press('End');
        await expect(handle).toHaveAttribute('aria-valuenow', String(max));
        await handle.press('Home');
        await handle.press('ArrowRight');
        await expect(handle).toHaveAttribute('aria-valuenow', String(min + 10));
        await expect(handle).toHaveCSS('touch-action', 'none');
        await handle.scrollIntoViewIfNeeded();
        const handleBox = await handle.boundingBox();
        if (!handleBox) throw new Error(`No resizer bounds for ${id}`);
        const x = handleBox.x + handleBox.width / 2;
        const y = handleBox.y + handleBox.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await expect(sidebar).toHaveClass(/sidebar-resizing/);
        await page.mouse.move(x + 30, y);
        await page.mouse.up();
        await expect(handle).toHaveAttribute('aria-valuenow', String(min + 40));
        await expect(sidebar).not.toHaveClass(/sidebar-resizing/);
    }
});

test('a push mini Sidebar flyout renders above positioned page content', async ({page}) => {
    await page.setViewportSize({width: 800, height: 500});
    await page.goto('/');
    await page.evaluate(() => {
        document.body.insertAdjacentHTML('beforeend', `
            <div style="display: flex; min-height: 400px;">
                <aside id="stack-sidebar" class="sidebar sidebar-push is-mini">
                    <div class="sidebar-content">
                        <ul class="sidebar-nav">
                            <li class="sidebar-item sidebar-dropdown">
                                <button type="button" class="sidebar-dropdown-trigger" aria-expanded="false">
                                    <span class="sidebar-icon">C</span>
                                    <span class="sidebar-label">Customers</span>
                                </button>
                                <div class="sidebar-dropdown-menu-wrapper">
                                    <div class="sidebar-dropdown-menu">
                                        <a href="#active" class="sidebar-dropdown-item">Active Users</a>
                                    </div>
                                </div>
                            </li>
                        </ul>
                    </div>
                </aside>
                <main style="flex: 1; padding: 8px;">
                    <div class="card card-padding-sm">
                        <div class="input-wrapper">
                            <div class="input" style="z-index: 100;">
                                <input class="input-field" type="text" placeholder="Overlapped field" />
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        `);
        window.lycoHarness!.init();
    });

    const sidebar = page.locator('#stack-sidebar');
    await sidebar.locator('.sidebar-dropdown-trigger').click();
    const item = sidebar.getByRole('link', {name: 'Active Users'});
    await expect(item).toBeVisible();

    const box = await item.boundingBox();
    if (!box) throw new Error('Expected mini sidebar flyout item to have a bounding box');
    const topHit = await page.evaluate(({x, y}) => {
        const element = document.elementFromPoint(x, y);
        return element?.closest('.sidebar-dropdown-item')?.textContent?.trim() ?? element?.className ?? null;
    }, {x: box.x + box.width / 2, y: box.y + box.height / 2});

    expect(topHit).toBe('Active Users');
});
