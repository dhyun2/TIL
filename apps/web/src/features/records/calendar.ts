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

/** 일요일마다 새 열을 시작하고 월 단위 보기에서는 월말까지 자리를 유지한다. */
export function calendar(today: string, period: Period) {
  const yearly = period === 'year' || period === 'all';
  const start = rangeStart(today, yearly ? 'year' : period);
  const date = new Date(start + 'T00:00:00Z');
  const weeks: { day: string; weekday: number }[][] = [];
  const end = new Date(today + 'T00:00:00Z');
  if (!yearly) end.setUTCMonth(end.getUTCMonth() + 1, 0);
  while (date <= end) {
    const weekday = date.getUTCDay();
    if (!weeks.length || weekday === 0) weeks.push([]);
    weeks.at(-1)!.push({ day: date.toISOString().slice(0, 10), weekday });
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return weeks;
}
// #endregion
