import {expect, test, type Locator} from '@playwright/test';
import {readDocsExampleHtml} from '../fixtures/docs-example-html';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

async function checkArrowActivation(tabs: Locator) {
    const overview = tabs.getByRole('tab', {name: 'Overview'});
    const integrations = tabs.getByRole('tab', {name: 'Integrations'});
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.getByRole('tabpanel', {name: 'Overview'})).toBeVisible();

    await overview.press('ArrowRight');
    await expect(integrations).toBeFocused();
    await expect(integrations).toHaveAttribute('aria-selected', 'true');
    await expect(overview).toHaveAttribute('aria-selected', 'false');
    await expect(tabs.getByRole('tabpanel', {name: 'Integrations'})).toContainText('Manage your connected third-party apps and webhooks.');
    const overviewPanel = await overview.getAttribute('aria-controls');
    expect(overviewPanel).toBeTruthy();
    await expect(tabs.locator(`[id="${overviewPanel}"]`)).toBeHidden();
}

test('the published Vanilla Tabs example updates the active panel and keeps one tab in the Tab order', async ({page}) => {
    const example = readDocsExampleHtml('Tabs/examples/StandardExample');
    await loadStaticVanillaPackage(page, `${example}<button type="button">After tabs</button>`);
    const tabs = page.locator('[data-lyco-tabs]');
    await expect(tabs.getByRole('tab', {name: 'Overview'})).toHaveAttribute('tabindex', '0');
    await checkArrowActivation(tabs);
    await expect(tabs.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
    await expect(tabs.getByRole('tab', {name: 'Integrations'})).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', {name: 'After tabs'})).toBeFocused();
});

test('the published React Tabs example activates its associated panel with the arrow keys', async ({page}) => {
    await page.goto('/docs-preview.html?component=tabs');
    const example = page.locator('.docs-code-example').filter({has: page.getByRole('heading', {name: 'Standard Tabs', exact: true})});
    await checkArrowActivation(example.locator('.docs-code-example__preview .tabs'));
});
