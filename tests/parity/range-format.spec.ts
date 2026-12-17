import {expect, test} from '@playwright/test';
import {readDocsExampleHtml} from '../fixtures/docs-example-html';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

test('the shipped Range examples format values as the user moves the native input', async ({page}) => {
    const examples = ['LocalizedFormatExample', 'FormatterExample'].map(name => readDocsExampleHtml(`Range/examples/${name}`));
    await loadStaticVanillaPackage(page, `<form>${examples.join('')}</form>`);
    const price = page.getByRole('slider', {name: 'Price'});
    const percent = page.getByRole('slider', {name: 'Progress'});
    const distance = page.getByRole('slider', {name: 'Distance'});
    const time = page.getByRole('slider', {name: 'Time'});
    const tooltip = (slider: typeof price) => slider.locator('..').locator('.range-tooltip-value');

    const euros = await page.evaluate(() => new Intl.NumberFormat('it-IT', {style: 'currency', currency: 'EUR'}).format(13));
    await price.press('ArrowRight');
    await expect(price).toHaveValue('13');
    await expect(tooltip(price)).toHaveText(euros);
    await percent.press('ArrowRight');
    await expect(tooltip(percent)).toHaveText('26%');
    await expect(percent).toHaveAttribute('aria-valuenow', '0.26');
    await distance.press('ArrowRight');
    await expect(tooltip(distance)).toHaveText('8 km');
    await time.press('ArrowRight');
    await expect(tooltip(time)).toHaveText('02:06');
});
