export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createIntlPartsParser(formatter: Intl.DateTimeFormat, sample: Date, allowMissingComma = false) {
  const {locale, numberingSystem, calendar} = formatter.resolvedOptions();
  const numbers = new Intl.NumberFormat(locale, {numberingSystem, useGrouping: false});
  const digits = new Map(Array.from({length: 10}, (_, digit) => [numbers.format(digit), String(digit)]));
  const digitPattern = new RegExp([...digits.keys()].map(escapeRegExp).join('|'), 'g');
  const normalize = (text: string): string => text.normalize('NFC')
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase(locale)
    .replace(digitPattern, digit => digits.get(digit)!);

  const fields: string[] = [];
  const pattern = formatter.formatToParts(sample).map(({type, value}) => {
    if (type === 'literal') {
      const literal = normalize(value);
      return allowMissingComma && literal === ', ' ? ',? ' : escapeRegExp(literal);
    }
    const field: string = type;
    fields.push(field);
    if (calendar === 'japanese' && field === 'year') return '(\\d+|元)';
    // Numeric captures separate adjacent fields, for example the year and era.
    if (['year', 'relatedYear', 'day', 'hour', 'minute'].includes(field) && /^\d+$/.test(normalize(value))) {
      return '(\\d+)';
    }
    return '(.+?)';
  }).join('');
  const expression = new RegExp(`^${pattern}$`);

  return {
    normalize,
    read(value: string): Map<string, string> | null {
      const match = expression.exec(normalize(value).trim());
      return match ? new Map(fields.map((field, index) => [field, match[index + 1]])) : null;
    },
    at(date: Date): Map<string, string> {
      return new Map(formatter.formatToParts(date).map(({type, value}) => [type, normalize(value)]));
    },
  };
}

export function readDecimal(text: string | undefined): number | undefined {
  if (text === undefined || !/^\d+$/.test(text)) return undefined;
  const value = Number(text);
  return Number.isSafeInteger(value) ? value : undefined;
}

export function equalIntlParts(a: string, b: string | undefined): boolean {
  return a === b || (readDecimal(a) !== undefined && readDecimal(a) === readDecimal(b));
}
