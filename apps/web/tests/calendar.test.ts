import assert from 'node:assert/strict';
import test from 'node:test';
import { calendar, rangeStart, selectedPeriod } from '../src/features/records/calendar.ts';

// #region 잔디와 기록 목록의 기간 경계
test('기본 기간과 올바르지 않은 기간은 이번 달로 표시한다', () => {
  for (const period of [null, 'invalid', 'constructor']) {
    assert.equal(selectedPeriod('2026-12-16', period, ''), 'month');
  }
  assert.equal(rangeStart('2026-12-16', 'month'), '2026-12-01');
  assert.equal(calendar('2024-02-15', 'month').flat().length, 29);
});

test('1일이 토요일인 달은 첫날부터 마지막 날까지 6개 주로 나눈다', () => {
  const weeks = calendar('2026-08-16', 'month');
  assert.equal(weeks.length, 6);
  assert.deepEqual(weeks[0], [{ day: '2026-08-01', weekday: 6 }]);
  assert.equal(weeks[5][0].day, '2026-08-30');
  assert.equal(weeks[5][1].day, '2026-08-31');
});

test('3개월은 연도를 넘어도 이번 달과 앞의 두 달을 온전히 표시한다', () => {
  const weeks = calendar('2027-01-31', 'quarter');
  assert.equal(weeks.flat().length, 92);
  assert.equal(weeks[0][0].day, '2026-11-01');
  assert.equal(weeks.at(-1)?.at(-1)?.day, '2027-01-31');
  assert.ok(weeks.every((week) => week.length <= 7 && week[0].weekday === 0));
  const month = calendar('2026-12-16', 'month');
  assert.equal(month[0][0].weekday, 2);
  assert.equal(month[1][0].day, '2026-12-06');
  assert.equal(month.at(-1)?.at(-1)?.day, '2026-12-31');
});

test('최근 1년과 이전에 공유한 날짜 링크가 열리는 범위를 확인한다', () => {
  const today = '2026-12-16';
  const weeks = calendar(today, 'year');
  assert.equal(weeks.flat().length, 365);
  assert.equal(weeks[0][0].day, '2025-12-17');
  assert.equal(weeks.at(-1)?.at(-1)?.day, today);
  assert.equal(rangeStart('2024-02-29', 'year'), '2023-03-01');
  assert.equal(calendar('2024-12-31', 'year').flat().length, 366);
  assert.equal(selectedPeriod(today, 'year', '2025-12-16'), 'all');
  assert.equal(selectedPeriod(today, null, '2026-11-26'), 'quarter');
  assert.equal(selectedPeriod(today, null, '2026-05-01'), 'year');
  assert.equal(selectedPeriod(today, null, '2023-01-01'), 'all');
  assert.equal(rangeStart(today, 'all'), '');
});
// #endregion
