import {expect, test} from '@playwright/test';

test('Vanilla Select preserves labels, distinct listboxes, and submitted values', async ({page}) => {
    await page.goto('/');
    await page.evaluate(() => {
        document.body.insertAdjacentHTML('beforeend', `<form id="select-contract">
            <label for="project">Project</label>
            <select id="project" name="project" class="select-custom" data-searchable="true"
                data-allow-custom="true" data-validate-pattern="work-[0-9]+" data-validate-message="Use a work code">
                <option value="work-1">One</option><option value="work-2">Two</option>
            </select>
            <label>Region <select class="select-custom" name="region"><option>North</option></select></label>
            <label>Team <select class="select-custom" name="team"><option>Design</option></select></label>
            <button type="reset">Reset Select</button>
        </form>`);
        window.lycoHarness?.init();
    });

    const project = page.getByRole('combobox', {name: 'Project', exact: true});
    await page.locator('label[for="project"]').click();
    await expect(project).toBeFocused();
    await project.press('ArrowDown');
    await expect(page.getByRole('option', {name: 'One'})).toHaveAttribute('id', await project.getAttribute('aria-activedescendant') ?? '');

    await project.fill('invalid');
    await project.press('Enter');
    await expect(page.getByRole('alert')).toHaveText('Use a work code');
    const storedValue = () => page.locator('#select-contract').evaluate(element => new FormData(element as HTMLFormElement).get('project'));
    expect(await storedValue()).toBe('work-1');
    await project.press('Escape');
    await expect(project).toHaveValue('One');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await project.fill('work-3');
    await project.press('Tab');
    expect(await storedValue()).toBe('work-3');

    const region = page.getByRole('combobox', {name: 'Region', exact: true});
    await expect(region).toBeFocused();
    await region.press('Enter');
    const regionId = await region.getAttribute('aria-controls');
    await expect(page.locator(`[id="${regionId}"]`)).toBeVisible();
    await region.press('Tab');
    const team = page.getByRole('combobox', {name: 'Team', exact: true});
    await expect(team).toBeFocused();
    await team.press('Space');
    const teamId = await team.getAttribute('aria-controls');
    expect(teamId).not.toBe(regionId);
    await expect(page.locator(`[id="${teamId}"]`)).toBeVisible();
    await team.press('Escape');
    await page.getByRole('button', {name: 'Reset Select'}).click();
    await expect(project).toHaveValue('One');
    expect(await storedValue()).toBe('work-1');
});

for (const allowCustomValues of [false, true]) {
    test(`React Select handles an empty search with custom values ${allowCustomValues ? 'enabled' : 'disabled'}`, async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('/');
        await page.evaluate(async ({url, allowCustomValues}) => {
            const {mountSelectFixture} = await import(url);
            mountSelectFixture(allowCustomValues);
        }, {url: '/select.tsx', allowCustomValues});

        const project = page.getByRole('combobox', {name: 'Project', exact: true});
        await page.locator('label[for="react-select-project"]').click();
        await expect(project).toBeFocused();
        await project.fill('unknown value');
        await expect(page.getByRole('option', {name: 'No options found'})).toBeVisible();
        await expect(project).not.toHaveAttribute('aria-activedescendant', /.+/);
        await project.press('Enter');
        await expect(page.getByLabel('Selected project')).toHaveText(allowCustomValues ? 'unknown value' : 'one');
        expect(errors).toEqual([]);
    });
}
