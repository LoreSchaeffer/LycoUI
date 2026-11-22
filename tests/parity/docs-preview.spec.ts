import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expect, test, type Page} from '@playwright/test';
import {previewAssetDirectory} from '../../packages/docs/src/components/html-preview-document';

const dist = fileURLToPath(new URL('../../packages/core/dist/', import.meta.url));
const docsOrigin = process.env.LYCO_DOCS_TEST_ORIGIN;

async function openDocsExample(page: Page, component: 'modal' | 'notification') {
    if (docsOrigin) {
        await page.goto(new URL(`/docs/components/${component}`, docsOrigin).href);
    } else {
        await page.route(`**/${previewAssetDirectory}/**`, async route => {
            const asset = new URL(route.request().url()).pathname.split(`/${previewAssetDirectory}/`)[1];
            const parts = asset?.split('/') ?? [];
            if (!parts.length || !parts.every(part => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..')) {
                await route.fulfill({status: 404});
                return;
            }
            await route.fulfill({path: join(dist, ...parts)});
        });
        await page.goto(`/docs-preview.html?component=${component}`);
    }
}

test('the Basic Modal docs example runs in both previews without sharing overlay state', async ({page}) => {
    await openDocsExample(page, 'modal');
    const example = page.locator('.docs-code-example').filter({has: page.getByRole('heading', {name: 'Basic Modal', exact: true})});
    const reactTrigger = example.getByRole('button', {name: 'Edit Profile'});
    await expect(reactTrigger).toHaveCSS('display', 'inline-flex');
    await reactTrigger.click();
    await expect(page.getByRole('dialog', {name: 'Edit Profile'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(reactTrigger).toBeFocused();
    const parentScroll = await page.evaluate(() => document.body.style.overflow);

    await example.getByRole('tab', {name: 'HTML'}).click();
    await expect(reactTrigger).toBeHidden();
    const preview = example.frameLocator('iframe[title="Basic Modal HTML preview"]');
    await expect(preview.locator('html')).toHaveAttribute('data-lyco-preview', 'ready');
    const vanillaTrigger = preview.getByRole('button', {name: 'Edit Profile'});
    await expect(vanillaTrigger).toHaveCSS('display', 'flex');
    await expect(vanillaTrigger).toHaveCSS('align-items', 'center');
    await expect(example.locator('.docs-code-example__code-wrapper')).toContainText('data-lyco-target');
    await vanillaTrigger.click();
    const dialog = preview.getByRole('dialog', {name: 'Edit Profile'});
    await expect(dialog).toHaveCSS('position', 'fixed');
    await expect(dialog.getByRole('button', {name: 'Close'})).toBeFocused();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe(parentScroll);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(vanillaTrigger).toBeFocused();

    await example.getByRole('tab', {name: 'React'}).click();
    await expect(example.locator('iframe')).toHaveCount(0);
    await expect(reactTrigger).toBeVisible();
});

test('the Notification Position HTML example runs its authored module in the preview', async ({page}) => {
    await openDocsExample(page, 'notification');
    const example = page.locator('.docs-code-example').filter({has: page.getByRole('heading', {name: 'Position', exact: true})});
    await example.getByRole('tab', {name: 'HTML'}).click();
    const preview = example.frameLocator('iframe[title="Position HTML preview"]');
    await expect(preview.locator('html')).toHaveAttribute('data-lyco-preview', 'ready');
    await preview.getByRole('combobox', {name: 'Position'}).selectOption('top-left');
    await preview.getByRole('button', {name: 'Fire notification'}).click();
    const message = 'Notification shown at top left.';
    await expect(preview.locator('.notification-stack-top-left').getByRole('status')).toHaveText(message);
    await expect(page.getByRole('status').filter({hasText: message})).toHaveCount(0);
});
