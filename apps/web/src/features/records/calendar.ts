// #region 학습 달력 집계

/** 주어진 날짜가 포함된 주까지 52주를 구성하고 실제 기록일을 센다. */
export function calendar(notes: readonly { day: string }[], today: string) {
  const end = new Date(today + 'T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - end.getUTCDay() - 51 * 7);
  const byDay = Object.groupBy(notes, (note) => note.day);
  const weeks = Array.from({ length: 52 }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + week * 7 + weekday);
      const day = date.toISOString().slice(0, 10);
      return { day, date, entries: byDay[day], future: day > today };
    }),
  );
  const count = weeks.flat().filter((cell) => !cell.future && cell.entries).length;
  return { weeks, count };
}
// #endregion
