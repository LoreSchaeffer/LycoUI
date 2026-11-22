import {parseDateString} from './date-model';
import {createIntlPartsParser, readDecimal} from './intl-parts';
import {parseTime} from './time-model';

export function parseDateTimeString(
  value: string,
  format: string,
  locale: string | undefined,
  formatter: Intl.DateTimeFormat,
  reference?: Date,
): Date | null {
  const sample = new Date(2024, 0, 15, 9, 30);
  const timeParser = createIntlPartsParser(formatter, sample);

  const parseLocalizedTime = (text: string): {hours: number; minutes: number} | null => {
    const parts = timeParser.read(text);
    const hour = readDecimal(parts?.get('hour'));
    const minutes = readDecimal(parts?.get('minute'));
    if (hour === undefined || minutes === undefined || minutes > 59) return parseTime(text);

    sample.setMinutes(minutes);
    for (let hours = 0; hours < 24; hours++) {
      sample.setHours(hours);
      const actual = timeParser.at(sample);
      if (hour === readDecimal(actual.get('hour')) && parts?.get('dayPeriod') === actual.get('dayPeriod')) {
        return {hours, minutes};
      }
    }
    return parseTime(text);
  };

  const text = value.trim();
  for (const separator of text.matchAll(/\s+/g)) {
    const time = parseLocalizedTime(text.slice(separator.index + separator[0].length));
    if (!time) continue;
    const date = parseDateString(text.slice(0, separator.index), format, locale, reference);
    if (!date) continue;

    const day = date.getDate();
    date.setHours(time.hours, time.minutes, 0, 0);
    if (date.getDate() === day && date.getHours() === time.hours && date.getMinutes() === time.minutes) return date;
  }
  return null;
}
