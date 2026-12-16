import { validDay } from '@til/journal/dates';

// #region 한국 날짜 기준 기간과 달력

export const periods = {
  month: '이번 달',
  quarter: '최근 3개월',
  year: '최근 52주',
  all: '모든',
};
export type Period = keyof typeof periods;

/** 이번 달과 직전 두 달은 월초부터, 52주는 이번 주를 포함한 일요일부터 센다. */
export function rangeStart(today: string, period: Period) {
  const date = new Date(today + 'T00:00:00Z');
  if (period === 'all') return '';
  if (period === 'year') date.setUTCDate(date.getUTCDate() - date.getUTCDay() - 51 * 7);
  else date.setUTCMonth(date.getUTCMonth() - (period === 'quarter' ? 2 : 0), 1);
  return date.toISOString().slice(0, 10);
}

/** 이전에 공유한 날짜 링크는 해당 날짜를 포함하는 기간으로 연다. */
export function selectedPeriod(today: string, value: string | null, day: string) {
  const period = value && Object.hasOwn(periods, value) ? (value as Period) : 'month';
  if (!validDay(day) || day >= rangeStart(today, period)) return period;
  return day >= rangeStart(today, 'quarter')
    ? 'quarter'
    : day >= rangeStart(today, 'year')
      ? 'year'
      : 'all';
}

/** 월별은 한 달씩, 연간은 일주일씩 묶는다. 마지막 줄의 미래 날짜도 위치를 유지한다. */
export function calendar(today: string, period: Period) {
  const yearly = period === 'year' || period === 'all';
  const start = rangeStart(today, yearly ? 'year' : period);
  const date = new Date(start + 'T00:00:00Z');
  return Array.from({ length: yearly ? 52 : period === 'quarter' ? 3 : 1 }, () => {
    const row = [];
    do {
      row.push({ day: date.toISOString().slice(0, 10), weekday: date.getUTCDay() });
      date.setUTCDate(date.getUTCDate() + 1);
    } while (yearly ? row.length < 7 : date.getUTCDate() !== 1);
    return row;
  });
}
// #endregion
