import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Range} from '../../packages/core/src/components/Range/Range';
import {initLycoRanges} from '../../packages/core/src/components/Range/Range.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

describe('Range tooltip formats', () => {
    it.each([
        {value: 12.5, locale: 'it-IT', format: {style: 'currency', currency: 'EUR'}, attrs: 'data-tooltip-currency="EUR"'},
        {value: 0.25, locale: 'en-US', format: {style: 'percent'}, attrs: ''},
        {value: 7, locale: 'en-US', format: {style: 'unit', unit: 'kilometer'}, attrs: 'data-tooltip-unit="kilometer"'},
    ] as const)('formats $format.style the same in React and declarative HTML', ({value, locale, format, attrs}) => {
        const host = document.createElement('div');
        host.innerHTML = renderToStaticMarkup(<Range defaultValue={value} step="0.01" tooltipFormat={{locale, ...format}}/>);
        host.insertAdjacentHTML('beforeend', `<input type="range" class="range-custom" step="0.01" value="${value}" data-tooltip-format="${format.style}" data-tooltip-locale="${locale}" ${attrs}>`);
        initLycoRanges(host);
        try {
            const expected = new Intl.NumberFormat(locale, format).format(value);
            expect(Array.from(host.querySelectorAll('.range-tooltip-value'), node => node.textContent)).toEqual([expected, expected]);
        } finally {
            controllerRegistry.destroy(host);
        }
    });

    it('keeps the registered formatter and safely falls back for invalid format options', () => {
        const host = document.createElement('div');
        const original = window.lycoFormatters;
        window.lycoFormatters = {clock: value => `${value}:00`};
        host.innerHTML = '<input type="range" class="range-custom" value="3" data-tooltip-format="clock"><input type="range" class="range-custom" value="4" data-tooltip-format="currency" data-tooltip-currency="invalid">';
        initLycoRanges(host);
        try {
            expect(Array.from(host.querySelectorAll('.range-tooltip-value'), node => node.textContent)).toEqual(['3:00', '4']);
        } finally {
            controllerRegistry.destroy(host);
            window.lycoFormatters = original;
        }
    });
});
