import {expect, test} from '@playwright/test';

const fixtureUrl = '/scoped-lifecycle.ts';

test('scoped Vanilla mount deduplicates nested roots and restores the authored nodes', async ({page}) => {
    await page.goto('/');
    await page.evaluate(async url => {
        const {initLycoUI} = await import(url);
        const tree = `<div class="accordion-custom">
            <div class="accordion-item-custom" data-title="Settings"><input value="authored"></div>
        </div><input type="range" class="range-custom" aria-valuenow="75">
        <nav class="pagination-custom" data-total-pages="3"><span>Pagination fallback</span></nav>`;
        document.body.insertAdjacentHTML('beforeend', `<section id="scoped-a"><div id="scoped-inner">${tree}</div></section><section id="scoped-b">${tree}</section>`);
        const first = document.querySelector('#scoped-a');
        initLycoUI(first);
        initLycoUI(first.querySelector('#scoped-inner'));
    }, fixtureUrl);

    const first = page.locator('#scoped-a');
    const sibling = page.locator('#scoped-b');
    await expect(first.locator('.accordion-button')).toHaveCount(1);
    await expect(first.locator('.range')).toHaveCount(1);
    await expect(sibling.locator('.accordion-button')).toHaveCount(0);
    await expect(sibling.locator('.range')).toHaveCount(0);
    await first.getByRole('button', {name: 'Settings'}).click();
    await first.getByRole('textbox').fill('edited');

    await page.evaluate(async url => {
        const {destroyLycoUI, initLycoUI} = await import(url);
        initLycoUI(document.querySelector('#scoped-b'));
        destroyLycoUI(document.querySelector('#scoped-inner'));
        destroyLycoUI(document.querySelector('#scoped-inner'));
    }, fixtureUrl);
    await expect(first.locator('.accordion-button')).toHaveCount(0);
    await expect(first.locator('input[type="range"]')).toHaveAttribute('aria-valuenow', '75');
    await expect(first.locator('.pagination-custom')).toHaveText('Pagination fallback');
    await expect(first.getByRole('textbox')).toHaveValue('edited');
    await expect(sibling.locator('.range')).toHaveCount(1);
    await expect(sibling.locator('.accordion-button')).toHaveCount(1);

    await page.evaluate(async url => {
        const {initLycoUI} = await import(url);
        initLycoUI(document.querySelector('#scoped-inner input[type="range"]'));
    }, fixtureUrl);
    await expect(first.locator('.range')).toHaveCount(1);
});

test('destroy cancels Alert dismissal and a remount starts a fresh timer', async ({page}) => {
    await page.goto('/');
    await page.clock.install();
    await page.evaluate(async url => {
        const {initLycoUI, destroyLycoUI} = await import(url);
        document.body.insertAdjacentHTML('beforeend', '<div id="timed-scope"><div class="alert" data-duration="0.05">Timed alert</div></div>');
        const scope = document.querySelector('#timed-scope');
        initLycoUI(scope);
        destroyLycoUI(scope);
    }, fixtureUrl);
    const scope = page.locator('#timed-scope');
    await page.clock.runFor(100);
    await expect(scope.getByText('Timed alert')).toBeVisible();
    await expect(scope.locator('.alert-progress')).toHaveCount(0);
    await page.evaluate(async url => {
        const {initLycoUI} = await import(url);
        initLycoUI(document.querySelector('#timed-scope'));
    }, fixtureUrl);
    await page.clock.runFor(100);
    await expect(scope.getByText('Timed alert')).toHaveCount(0);
});

test('a same-origin iframe owns its Tooltip portal and scoped Modal state', async ({page}) => {
    await page.goto('/');
    await page.evaluate(async url => {
        const {initLycoUI} = await import(url);
        const iframe = document.createElement('iframe');
        iframe.id = 'scoped-frame';
        iframe.srcdoc = `<section id="frame-root"><button data-lyco-tooltip="Local tooltip">Tip</button>
            <button data-lyco-toggle="modal" data-lyco-target="#lifecycle-modal">Frame modal</button>
            <div id="lifecycle-modal" class="modal hidden" style="display:none"><div class="modal-dialog"><button data-lyco-dismiss="modal">Close frame modal</button></div></div>
        </section>`;
        await new Promise<void>(resolve => {
            iframe.addEventListener('load', () => resolve(), {once: true});
            document.body.append(iframe);
        });
        initLycoUI(iframe.contentDocument?.querySelector('#frame-root'));
    }, fixtureUrl);
    const frame = page.frameLocator('#scoped-frame');
    await frame.getByRole('button', {name: 'Tip'}).focus();
    await expect(frame.getByRole('tooltip')).toHaveText('Local tooltip');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await frame.getByRole('button', {name: 'Frame modal'}).click();
    await expect(frame.locator('#lifecycle-modal')).toHaveCSS('display', 'flex');
    await expect(page.locator('#lifecycle-modal')).toHaveCSS('display', 'none');
    await expect(frame.locator('body')).toHaveClass(/modal-open/);
    await page.evaluate(async url => {
        const {destroyLycoUI} = await import(url);
        const iframe = document.querySelector<HTMLIFrameElement>('#scoped-frame');
        destroyLycoUI(iframe?.contentDocument?.querySelector('#frame-root'));
    }, fixtureUrl);
    await expect(frame.locator('#lifecycle-modal')).toHaveCSS('display', 'none');
    await expect(frame.locator('body')).not.toHaveClass(/modal-open/);
    await expect(frame.getByRole('tooltip')).toHaveCount(0);
    await expect(frame.getByRole('button', {name: 'Frame modal'})).not.toHaveAttribute('data-lyco-toggle-initialized', /.+/);
});
