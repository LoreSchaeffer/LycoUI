import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Page} from '@playwright/test';

const dist = fileURLToPath(new URL('../../packages/core/dist/', import.meta.url));
const staticOrigin = 'http://lyco-package.test';

export async function loadStaticVanillaPackage(page: Page, example: string, stylesheet?: string) {
    // Serve the dist bytes directly, as on a static host with no module transforms.
    await page.route(`${staticOrigin}/**`, async (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') {
            await route.fulfill({contentType: 'text/html', body: `<!doctype html>
                <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
                <link rel="stylesheet" href="/dist/lyco-ui.css"></head><body>
                ${example}<script type="module" src="/dist/vanilla.es.js"></script></body></html>`});
            return;
        }
        if (path === '/dist/lyco-ui.css' && stylesheet !== undefined) {
            await route.fulfill({contentType: 'text/css', body: stylesheet});
            return;
        }
        const parts = path.slice('/dist/'.length).split('/');
        if (path.startsWith('/dist/') && parts.every((part) => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..')) {
            await route.fulfill({path: join(dist, ...parts)});
        } else {
            await route.fulfill({status: 404});
        }
    });
    await page.goto(`${staticOrigin}/`);
    // Reuse the script module so unresolved dependencies fail the test before locator checks time out.
    await page.evaluate(async asset => { await import(asset); }, `${staticOrigin}/dist/vanilla.es.js`);
}
