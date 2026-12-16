import { validDay } from '@til/journal/dates';

// #region 한국 날짜 기준 기간과 달력

export const periods = {
  month: '이번 달',
  quarter: '최근 3개월',
  year: '최근 1년',
  all: '모든',
};
export type Period = keyof typeof periods;

/** 이번 달과 직전 두 달은 월초부터, 최근 1년은 작년 같은 날짜의 다음 날부터 센다. */
export function rangeStart(today: string, period: Period) {
  const date = new Date(today + 'T00:00:00Z');
  if (period === 'all') return '';
  if (period === 'year') {
    // 2월 29일의 작년 기준일은 2월 28일이다.
    const previousDay = today.endsWith('-02-29') ? 28 : date.getUTCDate();
    date.setUTCFullYear(date.getUTCFullYear() - 1, date.getUTCMonth(), previousDay + 1);
  } else date.setUTCMonth(date.getUTCMonth() - (period === 'quarter' ? 2 : 0), 1);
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
  const rows: { day: string; weekday: number }[][] = [];
  const end = new Date(today + 'T00:00:00Z');
  if (!yearly) end.setUTCMonth(end.getUTCMonth() + 1, 0);
  while (date <= end) {
    const weekday = date.getUTCDay();
    if (!rows.length || (yearly ? weekday === 0 : date.getUTCDate() === 1)) rows.push([]);
    rows.at(-1)!.push({ day: date.toISOString().slice(0, 10), weekday });
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return rows;
}
// #endregion
