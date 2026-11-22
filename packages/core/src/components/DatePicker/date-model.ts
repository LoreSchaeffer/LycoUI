import {createIntlPartsParser, equalIntlParts, escapeRegExp, readDecimal} from './intl-parts';

function createLocalDate(year: number, month: number, day: number): Date | null {
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? createLocalDate(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

export function formatLocalDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function clampDate(date: Date, min?: Date, max?: Date): Date {
  if (min && date < min) return min;
  if (max && date > max) return max;
  return date;
}

const dateStyles = ['short', 'medium', 'long', 'full'] as const;
type DateStyle = typeof dateStyles[number];

function isDateStyle(format: string): format is DateStyle {
  return (dateStyles as readonly string[]).includes(format);
}

export function formatDateString(date: Date, format: string, locale?: string): string {
  if (isDateStyle(format)) return new Intl.DateTimeFormat(locale, {dateStyle: format}).format(date);
  return format.replace('yyyy', String(date.getFullYear()).padStart(4, '0'))
    .replace('MM', String(date.getMonth() + 1).padStart(2, '0'))
    .replace('dd', String(date.getDate()).padStart(2, '0'));
}

type IntlPartsParser = ReturnType<typeof createIntlPartsParser>;

function resolveYear(text: string, referenceYear: number, displayedYear: string | undefined): number | undefined {
  const year = readDecimal(text);
  if (year === undefined) return undefined;
  if (text.length <= 2 && referenceYear >= 100 && /^\d{1,2}$/.test(displayedYear ?? '')) {
    return referenceYear + ((year - referenceYear % 100 + 150) % 100) - 50;
  }
  return year;
}

function parseGregorian(parts: Map<string, string>, parser: IntlPartsParser, reference: Date): Date | null | undefined {
  const sample = parser.at(reference);
  const year = resolveYear(parts.get('year') ?? '', reference.getFullYear(), sample.get('year'));
  const day = readDecimal(parts.get('day'));
  const month = parts.get('month');
  if (year === undefined || day === undefined || month === undefined) return null;

  const numericMonth = readDecimal(month);
  const expectsNumber = readDecimal(sample.get('month')) !== undefined;
  if (expectsNumber !== (numericMonth !== undefined)) return undefined;

  let monthNumber = numericMonth;
  if (!expectsNumber) {
    for (let index = 1; index <= 12; index++) {
      const monthSample = createLocalDate(year, index, 15);
      if (monthSample && equalIntlParts(month, parser.at(monthSample).get('month'))) {
        monthNumber = index;
        break;
      }
    }
  }
  if (monthNumber === undefined) return undefined;
  const candidate = createLocalDate(year, monthNumber, day);
  if (!candidate) return null;
  const formatted = parser.at(candidate);
  if (parts.has('weekday') && parts.get('weekday') !== formatted.get('weekday')) return null;
  if (parts.has('era') && parts.get('era') !== formatted.get('era')) return null;
  return candidate;
}

function japaneseEraReference(era: string | undefined, parser: IntlPartsParser, reference: Date): Date | undefined {
  if (!era || parser.at(reference).get('era') === era) return reference;
  // Sample a date in Meiji, Taishō, Shōwa, Heisei and Reiwa. Intl supplies the localized era name.
  return [1900, 1915, 1950, 2000, 2020]
    .map(year => new Date(year, 6, 1))
    .find(date => parser.at(date).get('era') === era);
}

function estimateHebrewYear(text: string, parser: IntlPartsParser, civilYear: number): number | undefined {
  const label = text.slice(text.lastIndexOf(' ') + 1);
  if (!/[א-ת]/.test(label)) return undefined;
  // The month can contain spaces, and the displayed year can omit its millennium.
  for (let distance = 0; distance <= 500; distance++) {
    for (const year of distance === 0 ? [civilYear] : [civilYear - distance, civilYear + distance]) {
      const sample = createLocalDate(year, 7, 1);
      if (sample && parser.at(sample).get('year') === label) return year;
    }
  }
  return undefined;
}

function parseOtherCalendar(
  value: string,
  parts: Map<string, string>,
  parser: IntlPartsParser,
  formatter: Intl.DateTimeFormat,
  reference: Date,
): Date | null {
  const {locale, calendar} = formatter.resolvedOptions();
  const eraReference = calendar === 'japanese' ? japaneseEraReference(parts.get('era'), parser, reference) : reference;
  if (!eraReference) return null;
  const numericYearFormat = new Intl.DateTimeFormat(locale, {calendar, numberingSystem: 'latn', year: 'numeric'});
  const readYear = (date: Date): number | undefined =>
    readDecimal(numericYearFormat.formatToParts(date).find(part => part.type === 'year')?.value);
  const referenceYear = readYear(eraReference);
  const displayedYear = parser.at(eraReference).get('year');
  const yearText = parts.get('year') ?? '';
  const year = calendar === 'japanese' && yearText === '元' ? 1
    : referenceYear === undefined ? undefined : resolveYear(yearText, referenceYear, displayedYear);
  const relatedYear = readDecimal(parts.get('relatedYear'));

  let estimate = relatedYear ?? eraReference.getFullYear();
  if (calendar === 'hebrew' && year === undefined) {
    estimate = estimateHebrewYear(yearText, parser, estimate) ?? estimate;
  }
  if (relatedYear === undefined && year !== undefined && referenceYear !== undefined) {
    estimate += year - referenceYear;
    // Calendars with leap months or shorter years can drift from the estimate.
    // Use the formatter to refine the year before comparing individual dates.
    if (calendar !== 'japanese') {
      for (let attempt = 0; attempt < 3; attempt++) {
        const sample = createLocalDate(estimate, 7, 1);
        const sampleYear = sample && readYear(sample);
        if (sampleYear == null || Math.abs(year - sampleYear) <= 1) break;
        estimate += year - sampleYear;
      }
    }
  }

  const text = parser.normalize(value).trim();
  for (const civilYear of [estimate, estimate + 1, estimate - 1]) {
    const day = createLocalDate(civilYear, 1, 1);
    if (!day) continue;
    day.setHours(12);
    while (day.getFullYear() === civilYear) {
      if (parser.normalize(formatter.format(day)).trim() === text) {
        return createLocalDate(civilYear, day.getMonth() + 1, day.getDate());
      }
      day.setDate(day.getDate() + 1);
    }
  }
  return null;
}

function parseLocalizedDate(value: string, style: DateStyle, locale: string | undefined, reference: Date): Date | null | undefined {
  const formatter = new Intl.DateTimeFormat(locale, {dateStyle: style});
  const {calendar, locale: resolvedLocale} = formatter.resolvedOptions();
  const parser = createIntlPartsParser(formatter, reference, /^en(?:-|$)/.test(resolvedLocale));
  if (parser.normalize(value).trim() === parser.normalize(formatter.format(reference)).trim()) {
    return createLocalDate(reference.getFullYear(), reference.getMonth() + 1, reference.getDate());
  }
  const parts = parser.read(value);
  if (!parts) return undefined;

  return calendar === 'gregory' || calendar === 'iso8601'
    ? parseGregorian(parts, parser, reference)
    : parseOtherCalendar(value, parts, parser, formatter, reference);
}

export function parseDateString(value: string, format: string, locale?: string, reference = new Date()): Date | null {
  if (isDateStyle(format)) {
    const anchor = Number.isNaN(reference.getTime()) ? new Date() : reference;
    const iso = parseLocalDate(value.trim());
    if (iso) {
      const {calendar} = new Intl.DateTimeFormat(locale).resolvedOptions();
      if (calendar === 'gregory' || calendar === 'iso8601') return iso;
    }
    for (const style of [format, ...dateStyles.filter(style => style !== format)]) {
      const date = parseLocalizedDate(value, style, locale, anchor);
      if (date !== undefined) return date;
    }
    if (!locale && /[a-z]/i.test(value) && new Intl.DateTimeFormat().resolvedOptions().locale !== 'en-US') {
      for (const style of ['medium', 'long', 'full'] as const) {
        const date = parseLocalizedDate(value, style, 'en-US', anchor);
        if (date !== undefined) return date;
      }
    }
    return iso;
  }

  const pattern = escapeRegExp(format).replace('yyyy', '(\\d{4})').replace('MM', '(\\d{1,2})').replace('dd', '(\\d{1,2})');
  const match = new RegExp(`^${pattern}$`).exec(value);
  if (!match) return null;
  const tokens: string[] = format.match(/yyyy|MM|dd/g) ?? [];
  if (['yyyy', 'MM', 'dd'].some(token => !tokens.includes(token))) return null;
  return createLocalDate(Number(match[tokens.indexOf('yyyy') + 1]), Number(match[tokens.indexOf('MM') + 1]), Number(match[tokens.indexOf('dd') + 1]));
}
