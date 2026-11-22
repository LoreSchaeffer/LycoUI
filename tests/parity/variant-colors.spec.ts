import {expect, test, type Page} from '@playwright/test';

async function readButtons(page: Page, selector: string) {
    return page.locator(selector).evaluateAll((buttons) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d', {willReadFrequently: true})!;
        const parse = (color: string) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            return [...context.getImageData(0, 0, 1, 1).data];
        };
        const over = (foreground: number[], backdrop: number[]) => {
            const alpha = foreground[3] / 255;
            return backdrop.map((channel, index) => channel + (foreground[index] - channel) * alpha);
        };
        const effectiveBackground = (element: Element | null): number[] => element
            ? over(parse(getComputedStyle(element).backgroundColor), effectiveBackground(element.parentElement))
            : [255, 255, 255];
        const luminance = (color: number[]) => color.map(channel => channel / 255)
            .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
            .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
        const contrast = (a: number[], b: number[]) => {
            const first = luminance(a) + 0.05;
            const second = luminance(b) + 0.05;
            return Math.max(first, second) / Math.min(first, second);
        };
        return buttons.map(button => {
            const css = getComputedStyle(button);
            const backdrop = effectiveBackground(button.parentElement);
            const background = over(parse(css.backgroundColor), backdrop);
            return {
                sample: (button as HTMLElement).dataset.sample,
                background: css.backgroundColor,
                color: css.color,
                border: css.borderTopColor,
                textContrast: contrast(over(parse(css.color), background), background),
                outlineContrast: contrast(over(parse(css.outlineColor), backdrop), backdrop),
                borderContrast: contrast(over(parse(css.borderTopColor), backdrop), backdrop),
            };
        });
    });
}

for (const runtime of ['source', 'package'] as const) {
    test(`${runtime} gives HTML modifiers and React variants the same colors`, async ({page}) => {
        await page.goto(`/variant-colors.html${runtime === 'package' ? '?package' : ''}`);
        await expect(page.locator('#react-buttons button')).toHaveCount(60);
        const pairs = [
            ['badge', '', 'background-color', '--color-success'],
            ['card', '', 'background-color', '--color-primary'],
            ['checkbox', ' [data-fixture="checkbox"] .checkbox-control', 'background-color', '--green-500'],
            ['radio', ' [data-fixture="radio"] .radio-control', 'background-color', '--color-success'],
            ['spinner', '', 'color', '--color-success'],
            ['progress', ' [data-pair="progress"] .progress-bar', 'background-color', '--color-success'],
            ['progress-default', ' [data-pair="progress-default"] .progress-bar', 'background-color', '--color-primary'],
            ['table-row', '', 'background-color', ''],
            ['table-cell', '', 'background-color', ''],
        ] as const;
        for (const [name, reactSelector, property, token] of pairs) {
            const html = page.locator(`#html-variants [data-pair="${name}"]`);
            const react = page.locator(`#react-variants${reactSelector || ` [data-pair="${name}"]`}`);
            const actual = await html.evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), property);
            await expect(react).toHaveCSS(property, actual);
            if (token) {
                const expected = await page.evaluate((token) => {
                    const probe = document.body.appendChild(document.createElement('span'));
                    probe.style.color = `var(${token})`;
                    const color = getComputedStyle(probe).color;
                    probe.remove();
                    return color;
                }, token);
                expect(actual, name).toBe(expected);
            }
        }
        const row = page.locator('#html-variants [data-pair="table-row"]');
        const cell = page.locator('#html-variants [data-pair="table-cell"]');
        await expect(row).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(cell).not.toHaveCSS('background-color', await row.evaluate(element => getComputedStyle(element).backgroundColor));

        for (const [legacy, sample] of [['Legacy neutral', 'secondary-solid'], ['Legacy base', 'primary-solid'], ['Legacy outlined', 'primary-outline']]) {
            const target = page.locator(`#html-buttons [data-sample="${sample}"]`);
            const alias = page.getByRole('button', {name: legacy, exact: true});
            for (const property of ['color', 'background-color', 'border-top-color']) {
                await expect(alias).toHaveCSS(property, await target.evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), property));
            }
        }
        const authored = page.getByRole('button', {name: 'Authored colors'});
        await expect(authored).toHaveCSS('color', 'rgb(0, 0, 0)');
        await expect(authored).toHaveCSS('background-color', 'rgb(255, 255, 255)');
        const disabled = page.getByRole('button', {name: 'Disabled success'});
        await expect(disabled).toBeDisabled();
        await expect(disabled).toHaveCSS('opacity', '0.5');
    });

    test(`${runtime} maintains button text contrast in normal, hovered and keyboard-focus states`, async ({page}) => {
        await page.goto(`/variant-colors.html${runtime === 'package' ? '?package' : ''}`);
        await expect(page.locator('#react-buttons button')).toHaveCount(60);
        for (const theme of ['slate', 'gray', 'zinc']) {
            await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
            await page.mouse.move(0, 0);
            const html = await readButtons(page, '#html-buttons button');
            const react = await readButtons(page, '#react-buttons button');
            expect(react).toEqual(html);
            for (const reading of html) {
                expect(reading.textContrast, `${theme} ${reading.sample} normal text`).toBeGreaterThanOrEqual(4.5);
                if (reading.sample?.endsWith('-outline')) {
                    expect(reading.borderContrast, `${theme} ${reading.sample} border`).toBeGreaterThanOrEqual(3);
                }
            }

            for (const sample of ['primary-solid', 'secondary-solid', 'danger-outline', 'purple-outline', 'white-ghost', 'secondary-ghost']) {
                const selector = `#html-buttons [data-sample="${sample}"]`;
                const button = page.locator(selector);
                await button.hover();
                const [hover] = await readButtons(page, selector);
                expect(hover.textContrast, `${theme} ${sample} hover`).toBeGreaterThanOrEqual(4.5);
                await page.mouse.move(0, 0);
                await button.focus();
                await page.keyboard.press('Shift+Tab');
                await page.keyboard.press('Tab');
                await expect(button).toBeFocused();
                await expect(button).toHaveCSS('outline-style', 'solid');
                const [focus] = await readButtons(page, selector);
                expect(focus.textContrast, `${theme} ${sample} focus text`).toBeGreaterThanOrEqual(4.5);
                expect(focus.outlineContrast, `${theme} ${sample} focus ring`).toBeGreaterThanOrEqual(3);
                await button.blur();
            }
        }
    });
}
