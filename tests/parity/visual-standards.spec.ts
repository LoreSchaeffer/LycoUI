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

test('the built CSS stops Spinner, Carousel, Accordion and ImageViewer motion when requested', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'no-preference'});
    await page.route('https://picsum.photos/**', route => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="navy"/></svg>',
    }));
    await loadStaticVanillaPackage(page, `
        <span class="spinner spinner-classic" role="status" aria-label="Loading items"></span>
        <span class="spinner spinner-growing" role="status" aria-label="Loading gallery"></span>
        <section class="carousel" data-lyco-carousel>
            <article class="carousel-slide">One</article><article class="carousel-slide">Two</article>
        </section>
        ${readDocsExampleHtml('Accordion/examples/BasicExample')}
        ${readDocsExampleHtml('ImageViewer/examples/Gallery')}
    `);

    const spinner = page.getByRole('status', {name: 'Loading items'});
    const growing = page.getByRole('status', {name: 'Loading gallery'});
    const carouselSlide = page.locator('.carousel-slide').first();
    const accordionPanel = page.locator('.accordion-collapse').first();
    await expect(spinner).toHaveCSS('animation-name', 'spinner-rotate');
    await expect(growing).toHaveCSS('animation-name', 'spinner-grow');
    await expect.poll(() => carouselSlide.evaluate(node => parseFloat(getComputedStyle(node).transitionDuration))).toBeGreaterThan(0);
    await expect.poll(() => accordionPanel.evaluate(node => parseFloat(getComputedStyle(node).transitionDuration))).toBeGreaterThan(0);

    await page.getByRole('button', {name: 'View Gallery'}).click();
    const viewer = page.locator('#my-viewer-gallery');
    await expect(viewer).toBeVisible();
    const stage = viewer.locator('.image-viewer-stage');
    await expect(stage).not.toHaveCSS('animation-name', 'none');

    await page.emulateMedia({reducedMotion: 'reduce'});
    await expect(spinner).toHaveCSS('animation-name', 'none');
    await expect(growing).toHaveCSS('animation-name', 'none');
    await expect(carouselSlide).toHaveCSS('transition-duration', /^0s(?:, 0s)*$/);
    await expect(accordionPanel).toHaveCSS('transition-duration', /^0s(?:, 0s)*$/);
    await expect(stage).toHaveCSS('animation-name', 'none');
    await expect(viewer.locator('.image-viewer-image-wrapper')).toHaveCSS('transition-duration', '0s');

    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await page.getByRole('button', {name: 'Account Settings'}).click();
    await expect(accordionPanel).toHaveAttribute('hidden', '');
});
