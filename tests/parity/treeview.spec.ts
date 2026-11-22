import {expect, test} from '@playwright/test';

for (const stack of ['React', 'Vanilla']) {
    test(`${stack} TreeView enters on the selection and navigates visible branches`, async ({page}) => {
        await page.goto('/');
        if (stack === 'React') {
            await page.evaluate(async (url: string) => (await import(url)).mountTree(), '/treeview.tsx');
        } else {
            await page.evaluate(() => {
                document.body.insertAdjacentHTML('beforeend', `
                    <button type="button">Before tree</button>
                    <ul data-lyco-treeview aria-label="Project files">
                        <li id="other">Other</li>
                        <li id="branch" data-lyco-selected>Folder<ul><li id="leaf">File</li></ul></li>
                    </ul>
                    <button type="button">After tree</button>`);
                window.lycoHarness!.init();
            });
        }
        const tree = page.getByRole('tree', {name: 'Project files'});
        const branch = tree.getByRole('treeitem', {name: 'Folder'});
        const leaf = tree.getByRole('treeitem', {name: 'File'});
        await page.getByRole('button', {name: 'Before tree'}).focus();
        await page.keyboard.press('Tab');
        await expect(branch).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(branch).toHaveAttribute('aria-expanded', 'true');
        await page.keyboard.press('ArrowRight');
        await expect(leaf).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(leaf).toHaveAttribute('aria-selected', 'true');
        await page.keyboard.press('ArrowLeft');
        await expect(branch).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(leaf).toBeHidden();
        await expect(tree.locator('[role=treeitem][tabindex="0"]')).toHaveCount(1);
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', {name: 'After tree'})).toBeFocused();
    });
}
