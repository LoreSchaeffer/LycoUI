import {expect, test, type Locator, type Page} from '@playwright/test';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

const file = '/data-media-contracts.html';
const pixel = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22900%22%20height=%22600%22%3E%3Crect%20width=%22900%22%20height=%22600%22%20fill=%22teal%22/%3E%3C/svg%3E';

test('React Code keeps the actual highlighted scroll box aligned on both axes at 320 px', async ({page}) => {
    await page.setViewportSize({width: 320, height: 600});
    await page.goto(file);
    const editor = page.getByRole('textbox', {name: 'Code editor'});
    const highlighted = page.locator('.code-highlight pre.shiki');
    await expect(highlighted).toBeAttached({timeout: 15000});
    const scrolled = await editor.evaluate(textarea => {
        textarea.scrollLeft = 180;
        textarea.scrollTop = 72;
        return [textarea.scrollLeft, textarea.scrollTop];
    });
    expect(scrolled[0]).toBeGreaterThan(0);
    expect(scrolled[1]).toBeGreaterThan(0);
    await expect.poll(() => highlighted.evaluate(pre => [pre.scrollLeft, pre.scrollTop])).toEqual(scrolled);
});

for (const stack of ['react', 'vanilla'] as const) {
    test(`${stack} Carousel keeps editing arrow keys local and reports settled scrolling once`, async ({page}) => {
        if (stack === 'react') await page.goto(file);
        else await loadStaticVanillaPackage(page, `
            <section data-lyco-carousel aria-label="Vanilla slides"><div data-lyco-carousel-track>
                <div data-lyco-carousel-slide><input aria-label="In-slide control"></div>
                <div data-lyco-carousel-slide>Second</div><div data-lyco-carousel-slide>Third</div>
            </div></section>`);
        const carousel = page.getByRole('region', {name: /slides/});
        const readEvents = () => carousel.getAttribute('data-slide-events');
        await carousel.evaluate(root => {
            const events: number[] = [];
            root.setAttribute('data-slide-events', '[]');
            root.addEventListener('lyco:carousel-change', event => {
                events.push((event as CustomEvent<{index: number}>).detail.index);
                root.setAttribute('data-slide-events', JSON.stringify(events));
            });
        });
        await carousel.getByRole('textbox', {name: 'In-slide control'}).press('ArrowRight');
        expect(await readEvents()).toBe('[]');
        await carousel.press('ArrowRight');
        await expect(carousel.getByRole('button', {name: 'Go to slide 2'})).toHaveAttribute('aria-current', 'true');
        await expect.poll(readEvents).toBe('[1]');
        const track = carousel.locator('.carousel-track');
        await expect.poll(() => track.evaluate(node => node.scrollLeft / node.clientWidth)).toBeGreaterThanOrEqual(1);
        await track.evaluate(node => node.scrollTo({left: node.scrollWidth, behavior: 'instant'}));
        await expect(carousel.getByRole('button', {name: 'Go to slide 3'})).toHaveAttribute('aria-current', 'true');
        await expect.poll(readEvents).toBe('[1,2]');
        if (stack === 'react') await expect(page.locator('#react-slides')).toHaveText('1,2');
    });

    test(`${stack} compact pagination restores its trigger and preserves real blur destinations`, async ({page}) => {
        if (stack === 'react') await page.goto(file);
        else await loadStaticVanillaPackage(page, '<nav class="pagination-custom" data-variant="compact" data-current-page="2" data-total-pages="4"></nav>');
        const pagination = page.getByRole('navigation', {name: 'Pagination'});
        const pageButton = (current: number) => pagination.getByRole('button', {name: new RegExp(`Page ${current} of 4`)});
        const input = pagination.getByRole('spinbutton', {name: 'Current page'});
        await pageButton(2).press('Enter');
        await expect(input).toBeFocused();
        await input.fill('');
        await input.press('Tab');
        await expect(input).toHaveCount(0);
        await expect(pagination.getByRole('button', {name: 'Next page'})).toBeFocused();
        await pageButton(2).press('Space');
        await input.fill('3');
        await input.press('Enter');
        await expect(pageButton(3)).toBeFocused();
        await pageButton(3).press('Enter');
        await input.fill('4');
        await input.press('Escape');
        await expect(pageButton(3)).toBeFocused();
    });

    test(`${stack} gallery labels photos and keeps portrait and landscape controls reachable`, async ({page}) => {
        await page.setViewportSize({width: 320, height: 600});
        if (stack === 'react') await page.goto(file);
        else await loadVanillaGallery(page);
        const opener = page.getByRole('button', {name: 'Open React gallery'.replace('React', stack === 'react' ? 'React' : 'HTML')});
        await opener.click();
        const gallery = page.getByRole('dialog', {name: 'Image viewer'});
        await expect(gallery.getByRole('img', {name: 'Coast dawn'})).toBeVisible();
        const newPhoto = gallery.getByRole('button', {name: 'View Blue lake'});
        await newPhoto.click();
        await expect(gallery.getByRole('img', {name: 'Blue lake'})).toBeVisible();
        await expect(newPhoto).toHaveAttribute('aria-current', 'true');
        const zoom = gallery.getByRole('button', {name: 'Zoom in'});
        const reset = gallery.getByRole('button', {name: 'Reset zoom'});
        await zoom.press('Enter');
        const wrapper = gallery.locator('.image-viewer-image-wrapper');
        await expect(wrapper).toHaveAttribute('style', /scale\(1\.25\)/);
        await reset.press('Enter');
        await expect(wrapper).toHaveAttribute('style', /scale\(1\)/);
        await expect(reset).toHaveAttribute('aria-disabled', 'true');
        await keepGalleryInsideViewport(page, gallery, 320, 600);
        await page.setViewportSize({width: 568, height: 320});
        await keepGalleryInsideViewport(page, gallery, 568, 320);
        for (let step = 0; step < 4; step += 1) await zoom.press('Enter');
        await expect(wrapper).toHaveAttribute('style', /scale\(2\)/);
        const photo = gallery.getByRole('img', {name: 'Blue lake'});
        const bounds = await photo.boundingBox();
        expect(bounds).not.toBeNull();
        if (!bounds) return;
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.down();
        await page.mouse.move(0, 1);
        await page.mouse.up();
        const pan = await wrapper.evaluate((node: HTMLElement) => {
            const match = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(node.style.transform);
            return {y: Number(match?.[2]), limit: Math.max(0, ((node.querySelector('img')?.offsetHeight ?? 0) * 2 - (node.parentElement?.clientHeight ?? 0)) / 2)};
        });
        expect(pan.y).toBeLessThan(0);
        expect(Math.abs(pan.y)).toBeLessThanOrEqual(pan.limit + 1);
        await page.keyboard.press('Escape');
        await expect(gallery).toBeHidden();
        await expect(opener).toBeFocused();
    });
}

test('the published Vanilla bundle updates authored Avatar, ProgressBar and Stepper markup', async ({page}) => {
    await loadStaticVanillaPackage(page, `
        <div class="avatar avatar-circle avatar-md" data-lyco-avatar><img class="avatar-image" src="data:image/png;base64,broken" alt="Jane Doe"><span class="avatar-fallback" hidden>JD</span></div>
        <div class="progress" data-lyco-progress data-value="40" data-max="80" aria-label="Download"><div class="progress-bar"></div></div>
        <ol class="stepper stepper-horizontal" data-active-step="1"><li class="step"><div class="step-title">Cart</div></li><li class="step"><div class="step-title">Checkout</div></li><li class="step"><div class="step-title">Receipt</div></li></ol>`);
    const avatar = page.locator('.avatar');
    await expect(avatar.getByRole('img', {name: 'Jane Doe'})).toHaveText('JD');
    await expect(avatar.locator('img')).toBeHidden();
    await avatar.locator('img').evaluate((image: HTMLImageElement, src) => { image.src = src; }, pixel);
    await expect(avatar.locator('img')).toBeVisible();
    await expect(avatar.locator('.avatar-fallback')).toBeHidden();
    const progress = page.getByRole('progressbar', {name: 'Download'});
    await expect(progress).toHaveAttribute('aria-valuenow', '40');
    await expect(progress.locator('.progress-bar')).toHaveAttribute('style', /scaleX\(0\.5\)/);
    await expect(progress.locator('.progress-bar')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await progress.evaluate((node: HTMLElement) => { node.dataset.value = '160'; });
    await expect(progress).toHaveAttribute('aria-valuenow', '80');
    await expect(progress.locator('.progress-bar')).toHaveAttribute('style', /scaleX\(1\)/);
    const stepper = page.locator('.stepper');
    await expect(stepper.locator('[aria-current="step"]')).toHaveText('Checkout');
    await expect(stepper.locator('.step.is-completed .visually-hidden')).toHaveText('Completed:');
    await stepper.evaluate((node: HTMLElement) => { node.dataset.activeStep = '2'; });
    await expect(stepper.locator('[aria-current="step"]')).toHaveText('Receipt');
    await expect(stepper.locator('.step.is-completed')).toHaveCount(2);
});

for (const stack of ['react', 'vanilla'] as const) {
    test(`${stack} Video keeps lazy iframe attributes and fits narrow portrait and landscape viewports`, async ({page}) => {
        if (stack === 'react') {
            await page.goto(file);
        } else {
            await loadStaticVanillaPackage(page, `
                <div class="lyco-video" style="--lyco-video-ratio: 16 / 9;">
                    <iframe src="data:text/html;charset=utf-8,%3Cbody%20style%3D%22margin%3A0%3Bbackground%3A%23111%22%3E%3C%2Fbody%3E"
                            title="Local video preview" allowfullscreen loading="lazy"></iframe>
                </div>`);
        }
        const video = page.locator('.lyco-video').first();
        const frame = video.locator('iframe');
        await expect(frame).toHaveAttribute('loading', 'lazy');
        await expect(frame).toHaveAttribute('title', 'Local video preview');
        for (const viewport of [{width: 320, height: 568}, {width: 568, height: 320}]) {
            await page.setViewportSize(viewport);
            const box = (await video.boundingBox())!;
            expect(box.width).toBeLessThanOrEqual(viewport.width);
            expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
        }
    });
}

async function loadVanillaGallery(page: Page) {
    await loadStaticVanillaPackage(page, `
        <button type="button" data-lyco-toggle="modal" data-lyco-target="#gallery">Open HTML gallery</button>
        <dialog id="gallery" class="modal image-viewer"><div class="image-viewer-container">
            <button class="image-viewer-close" data-lyco-dismiss="modal">×</button>
            <button class="image-viewer-nav image-viewer-nav-prev">‹</button>
            <div class="image-viewer-image-wrapper"><img class="image-viewer-image" src="${pixel}" alt="Coast dawn"></div>
            <button class="image-viewer-nav image-viewer-nav-next">›</button>
            <div class="image-viewer-thumbnails"><div class="image-viewer-thumbnails-track">
                <button class="image-viewer-thumbnail is-active" data-image-src="${pixel}" data-image-alt="Coast dawn"><img alt="" src="${pixel}"></button>
                <button class="image-viewer-thumbnail" data-image-src="${pixel}" data-image-alt="Blue lake"><img alt="" src="${pixel}"></button>
            </div></div>
        </div></dialog>`);
}

async function keepGalleryInsideViewport(page: Page, gallery: Locator, width: number, height: number) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    for (const button of await gallery.getByRole('button').all()) {
        const bounds = await button.boundingBox();
        expect(bounds).not.toBeNull();
        if (!bounds) continue;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.y).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
    }
}
