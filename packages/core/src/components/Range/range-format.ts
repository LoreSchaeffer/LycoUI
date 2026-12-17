export type RangeTooltipFormat = {locale?: string} & (
    {style?: 'decimal'} | {style: 'percent'} | {style: 'currency'; currency: string} | {style: 'unit'; unit: string}
);

export function createRangeTooltipFormatter(format?: RangeTooltipFormat): (value: number) => string {
    if (!format) return String;
    const {locale, ...options} = format;
    try {
        return new Intl.NumberFormat(locale, options).format;
    } catch (error) {
        if (error instanceof RangeError || error instanceof TypeError) return String;
        throw error;
    }
}
