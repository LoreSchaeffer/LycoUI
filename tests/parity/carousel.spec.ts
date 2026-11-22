import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';

test('real Vanilla carousel builds the React-equivalent controls and restores authored slides', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', `
      <section id="native-carousel" class="carousel" data-lyco-carousel data-infinite="true" tabindex="0">
        <article class="carousel-slide" aria-label="original-one">One</article>
        <article class="carousel-slide" aria-label="original-two">Two</article>
      </section>`);
    window.lycoHarness?.init();
  });

  const carousel = page.locator('#native-carousel');
  await expect(carousel).toHaveAttribute('role', 'region');
  await expect(carousel.locator(':scope > .carousel-track > .carousel-slide')).toHaveCount(4);
  await expect(carousel.locator('.carousel-arrow-prev')).toBeEnabled();
  await carousel.press('ArrowRight');
  await expect(carousel.locator('.carousel-arrow-prev')).toBeEnabled();
  await expect(carousel.locator('.carousel-dot[aria-current]')).toHaveCount(1);

  await page.evaluate(() => window.lycoHarness?.destroy());
  await expect(carousel.locator(':scope > .carousel-track')).toHaveCount(0);
  await expect(carousel.locator(':scope > .carousel-slide')).toHaveCount(2);
  await expect(carousel.locator('.carousel-slide').first()).toHaveAttribute('aria-label', 'original-one');
  await expect(carousel.locator('.carousel-arrow-prev')).toHaveCount(0);
});

test('the published Carousel HTML creates controls and clones once', async ({page}) => {
    await page.goto('/');
    const examples = ['ImageExample.tsx', 'CardExample.tsx'].map(file => {
        const source = readFileSync(new URL('../../packages/docs/src/pages/components/Carousel/examples/' + file, import.meta.url), 'utf8');
        return source.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
    });
    expect(examples.every(Boolean)).toBe(true);
    await page.route('https://images.unsplash.com/**', route => route.abort());
    await page.evaluate((html: string) => {
        document.body.insertAdjacentHTML('beforeend', html);
        window.lycoHarness!.init();
        window.lycoHarness!.init();
    }, examples.join(''));
    const photos = page.getByRole('region', {name: 'Landscape photos'});
    await expect(photos.getByRole('button', {name: 'Next slide'})).toHaveCount(1);
    await expect(photos.locator('.carousel-dot')).toHaveCount(3);
    await photos.getByRole('button', {name: 'Next slide'}).click();
    await expect(photos.getByRole('button', {name: 'Go to slide 2'})).toHaveAttribute('aria-current', 'true');
    const cards = page.getByRole('region', {name: 'Featured cards'});
    await expect(cards.locator('[data-lyco-carousel-clone]')).toHaveCount(2);
    await expect(cards.locator('.carousel-dots')).toHaveCount(0);
});
