import {Range} from '@loreschaeffer/lyco-ui';

export const title = 'Localized Formats';
export const order = 7;
export const description = <p>Format the tooltip as currency, a percentage, or a unit. Percentage formatting uses a fraction, so 0.25 displays as 25%.</p>;

export const vanillaHtml = `
<input type="range" class="range-custom" aria-label="Price" min="0" max="100" step="0.5" value="12.5"
       data-tooltip-format="currency" data-tooltip-currency="EUR" data-tooltip-locale="it-IT">
<input type="range" class="range-custom" aria-label="Progress" min="0" max="1" step="0.01" value="0.25"
       data-tooltip-format="percent" data-tooltip-locale="en-US">
<input type="range" class="range-custom" aria-label="Distance" min="0" max="20" value="7"
       data-tooltip-format="unit" data-tooltip-unit="kilometer" data-tooltip-locale="en-US">
`;

export default function LocalizedFormatExample() {
    return <>
        <Range aria-label="Price" min={0} max={100} step={0.5} defaultValue={12.5}
               tooltipFormat={{style: 'currency', currency: 'EUR', locale: 'it-IT'}}/>
        <Range aria-label="Progress" min={0} max={1} step={0.01} defaultValue={0.25}
               tooltipFormat={{style: 'percent', locale: 'en-US'}}/>
        <Range aria-label="Distance" min={0} max={20} defaultValue={7}
               tooltipFormat={{style: 'unit', unit: 'kilometer', locale: 'en-US'}}/>
    </>;
}
