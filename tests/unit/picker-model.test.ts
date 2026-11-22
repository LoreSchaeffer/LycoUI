import {describe, expect, it} from 'vitest';
import {clampDate, formatDateString, formatLocalDate, parseDateString, parseLocalDate} from '../../packages/core/src/components/DatePicker/date-model';
import {formatTime, parseTime} from '../../packages/core/src/components/DatePicker/time-model';

describe('picker models', () => {
  it('parses valid local leap dates without UTC conversion', () => {
    const date = parseLocalDate('2024-02-29');
    expect(date && formatLocalDate(date)).toBe('2024-02-29');
    expect(parseLocalDate('2023-02-29')).toBeNull();
  });
  it('clamps date limits and handles 12-hour noon/midnight', () => {
    expect(formatLocalDate(clampDate(new Date(2024, 0, 1), new Date(2024, 0, 2)))).toBe('2024-01-02');
    expect(formatTime({hours: 0, minutes: 0}, true)).toBe('12:00 AM');
    expect(formatTime({hours: 12, minutes: 0}, true)).toBe('12:00 PM');
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('12:30 AM')).toEqual({hours: 0, minutes: 30});
    expect(parseTime('1:30 PM')).toEqual({hours: 13, minutes: 30});
  });
  it('rejects incomplete and normalized locale date strings', () => {
    expect(parseDateString('1', 'medium')).toBeNull();
    expect(parseDateString('Feb 30, 2024', 'medium')).toBeNull();
    expect(parseDateString('Feb 29, 2024', 'medium')).not.toBeNull();
  });

  it.each(['it-IT', 'en-US', 'de-DE', 'fr-FR', 'ar-EG', 'th-TH', 'fa-IR', 'ja-JP-u-ca-japanese', 'zh-CN-u-ca-chinese', 'he-IL-u-ca-hebrew'])(
    'parses each dateStyle using the same locale as its presentation (%s)', (locale) => {
      const value = new Date(2024, 1, 29);
      const reference = new Date(2024, 6, 15);
      for (const format of ['short', 'medium', 'long', 'full']) {
        const displayed = formatDateString(value, format, locale);
        expect(parseDateString(displayed, format, locale, reference), `${format}: ${displayed}`).toEqual(value);
      }
    },
  );

  it('resolves abbreviated years near the current value and keeps the locale day/month order', () => {
    expect(parseDateString('1/2/24', 'short', 'en-US', new Date(1935, 0, 1))).toEqual(new Date(1924, 0, 2));
    expect(parseDateString('01/02/24', 'short', 'it-IT', new Date(2026, 0, 1))).toEqual(new Date(2024, 1, 1));
    expect(parseDateString('01/02/1924', 'short', 'it-IT', new Date(2026, 0, 1))).toEqual(new Date(1924, 1, 1));
  });

  it('rejects impossible dates and mismatched weekdays without reinterpreting the locale order', () => {
    expect(parseDateString('02/29/2023', 'short', 'en-US')).toBeNull();
    expect(parseDateString('31/02/24', 'short', 'it-IT')).toBeNull();
    expect(parseDateString('02/13/2024', 'short', 'it-IT')).toBeNull();
    expect(parseDateString('Friday, February 29, 2024', 'full', 'en-US')).toBeNull();
    expect(parseDateString('29.02.2024', 'dd.MM.yyyy')).toEqual(new Date(2024, 1, 29));
  });

  it('retains typed ISO dates and alternate textual spellings', () => {
    expect(parseDateString('2024-02-29', 'short', 'nl-NL')).toEqual(new Date(2024, 1, 29));
    expect(parseDateString('1 January 2025', 'medium', 'en-GB')).toEqual(new Date(2025, 0, 1));
    expect(parseDateString('Feb 29 2024', 'medium', 'en-US')).toEqual(new Date(2024, 1, 29));
  });

  it('uses the Japanese era in the input when it differs from the current value', () => {
    const locale = 'ja-JP-u-ca-japanese';
    const reference = new Date(2026, 8, 15);
    for (const value of [new Date(2018, 1, 3), new Date(2019, 3, 30), new Date(2019, 4, 1)]) {
      for (const format of ['short', 'medium', 'long', 'full']) {
        expect(parseDateString(formatDateString(value, format, locale), format, locale, reference)).toEqual(value);
      }
    }
  });

  it('reads a Hebrew calendar year written in letters when the selected year differs', () => {
    const locale = 'he-IL-u-ca-hebrew';
    const value = new Date(1998, 1, 15);
    const reference = new Date(2026, 8, 15);
    expect(parseDateString(formatDateString(value, 'medium', locale), 'medium', locale, reference)).toEqual(value);
  });
});
