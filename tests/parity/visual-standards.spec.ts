import {expect, test} from '@playwright/test';
import {readDocsExampleHtml} from '../fixtures/docs-example-html';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

test('the published Sidebar overlay removes its transitions for reduced motion', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'no-preference'});
    await loadStaticVanillaPackage(page, readDocsExampleHtml('Sidebar/examples/OverlayExample'));
    const trigger = page.getByRole('button', {name: 'Open Drawer'});
    const drawer = page.locator('#my-sidebar');
    await expect(drawer).toHaveCSS('transition-property', 'transform, visibility');
    expect(await drawer.evaluate(element => parseFloat(getComputedStyle(element).transitionDuration))).toBeGreaterThan(0);

    await page.emulateMedia({reducedMotion: 'reduce'});
    await expect(drawer).toHaveCSS('transition-duration', '0s');
    await trigger.click();
    await expect(drawer).toHaveCSS('transform', 'none');
    await expect(page.locator('.sidebar-backdrop.is-open')).toHaveCSS('transition-duration', '0s');
    await expect(drawer.getByRole('button', {name: 'Close drawer'})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
});
