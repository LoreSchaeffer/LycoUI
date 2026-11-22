import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';

const example = (filename: string) => {
    const path = new URL(`../../packages/docs/src/pages/components/DataTable/examples/${filename}.tsx`, import.meta.url);
    const html = readFileSync(path, 'utf8').match(/export const vanillaHtml = `([\s\S]*?)`;/)?.[1];
    if (!html) throw new Error(`Missing HTML snippet in ${filename}`);
    return html;
};

async function mountSnippet(page: Page, filename: string) {
    await page.goto('/');
    await page.evaluate(html => {
        document.body.insertAdjacentHTML('beforeend', html);
        window.lycoHarness?.init();
    }, example(filename));
}

async function mountReact(page: Page, reorderable: boolean) {
    await page.goto('/');
    await page.evaluate(async ({url, reorderable}) => {
        const {mountDataTable} = await import(url);
        mountDataTable(reorderable);
    }, {url: '/data-table.tsx', reorderable});
}

test('the published Basic and Persistence snippets paginate authored rows and restore the saved view', async ({page}) => {
    await mountSnippet(page, 'BasicExample');
    const users = page.getByRole('table', {name: 'Users'});
    await expect(users.locator('tbody tr')).toHaveCount(2);
    await page.getByRole('button', {name: 'Next page'}).click();
    await expect(users.locator('tbody tr').first()).toContainText('Katherine');
    await page.getByRole('combobox', {name: 'Rows per page:'}).selectOption('4');
    await expect(users.locator('tbody tr')).toHaveCount(4);
    await expect(page.getByRole('navigation', {name: 'Pagination'})).toHaveCount(0);

    await mountSnippet(page, 'PersistenceExample');
    await page.getByRole('button', {name: 'Next page'}).click();
    await expect(page.getByRole('table', {name: 'Tasks'}).locator('tbody tr').first()).toContainText('Add dark mode');
    await mountSnippet(page, 'PersistenceExample');
    await expect(page.getByRole('table', {name: 'Tasks'}).locator('tbody tr').first()).toContainText('Add dark mode');
});

test('the published Loading snippet transitions through rows and a searchable empty state', async ({page}) => {
    await mountSnippet(page, 'LoadingExample');
    const table = page.getByRole('table', {name: 'Items'});
    await expect(table).toHaveAttribute('aria-busy', 'true');
    await expect(table.locator('tbody .spinner')).toBeVisible();
    await page.evaluate(async url => {
        const {showDataTableRows} = await import(url);
        showDataTableRows(document.querySelector('table[data-lyco-datatable]'));
    }, '/data-table.tsx');
    await expect(table.locator('tbody td').nth(1)).toHaveText('Project');
    await expect(table.locator('[role="status"]')).toHaveCount(0);
    await page.getByRole('searchbox', {name: 'Search...'}).fill('does not match');
    await expect(table.locator('[role="status"]')).toHaveText('No data available');
    await expect(table.locator('tbody td')).toHaveAttribute('colspan', '3');
});

test('React DataTable uses sort and selection controls with keyboard and follows the actual rows', async ({page}) => {
    await mountReact(page, false);
    const sort = page.getByRole('button', {name: 'Name', exact: true});
    const header = page.getByRole('columnheader', {name: 'Name'});
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await sort.press('Space');
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    await expect(page.locator('tbody tr').first()).toContainText('Zoe');
    await page.getByRole('row', {name: /Zoe/}).getByRole('checkbox').press('Space');
    const selectAll = page.getByRole('checkbox', {name: 'Select all rows'});
    await expect(selectAll).toHaveJSProperty('indeterminate', true);
    await sort.press('Enter');
    await expect(page.locator('tbody tr').first()).toContainText('Ada');
    await page.getByRole('button', {name: 'Next page'}).press('Enter');
    await expect(page.getByRole('row', {name: /Zoe/}).getByRole('checkbox')).toBeChecked();
});

test('the published Vanilla features example offers keyboard sorting and selection', async ({page}) => {
    await mountSnippet(page, 'KitchenSinkExample');
    const amount = page.getByRole('button', {name: 'Amount'});
    await amount.press('Enter');
    await expect(page.getByRole('columnheader', {name: 'Amount'})).toHaveAttribute('aria-sort', 'ascending');
    await expect(page.locator('tbody tr').first()).toContainText('Software subscription');
    await page.locator('tbody tr').first().getByRole('checkbox').press('Space');
    const selectAll = page.getByRole('checkbox', {name: 'Select all rows'});
    await expect(selectAll).toHaveJSProperty('indeterminate', true);
    await selectAll.press('Space');
    await expect(selectAll).toBeChecked();
    await page.getByRole('button', {name: 'Next page'}).press('Enter');
    await expect(page.locator('tbody tr').first().getByRole('checkbox')).toBeChecked();
});

test.describe('DataTable on touch', () => {
    test.use({hasTouch: true});

    test('React and Vanilla move rows with tap and Alt plus an arrow key', async ({page}) => {
        await mountReact(page, true);
        await page.getByRole('button', {name: 'Move row 1 down'}).tap();
        await expect(page.locator('tbody tr').first()).toContainText('Ada');
        await expect(page.getByLabel('Last move')).toHaveText('0 → 1');
        await page.getByRole('button', {name: 'Move row 2 up'}).press('Alt+ArrowUp');
        await expect(page.locator('tbody tr').first()).toContainText('Zoe');

        await mountSnippet(page, 'DragDropExample');
        await page.getByRole('button', {name: 'Move row 1 down'}).tap();
        await expect(page.locator('tbody tr').first()).toContainText('Design mockups');
        await page.getByRole('button', {name: 'Move row 2 up'}).press('Alt+ArrowUp');
        await expect(page.locator('tbody tr').first()).toContainText('Gather requirements');
    });
});
