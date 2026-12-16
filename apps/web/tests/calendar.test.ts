import assert from 'node:assert/strict';
import test from 'node:test';
import { calendar, rangeStart, selectedPeriod } from '../src/features/records/calendar.ts';

// #region 잔디와 기록 목록의 기간 경계
test('기본 기간과 올바르지 않은 기간은 이번 달로 표시한다', () => {
  for (const period of [null, 'invalid', 'constructor']) {
    assert.equal(selectedPeriod('2026-12-16', period, ''), 'month');
  }
  assert.equal(rangeStart('2026-12-16', 'month'), '2026-12-01');
  assert.equal(calendar('2024-02-15', 'month')[0].length, 29);
});

test('3개월은 연도를 넘어도 이번 달과 앞의 두 달을 온전히 표시한다', () => {
  const rows = calendar('2027-01-31', 'quarter');
  assert.deepEqual(
    rows.map((row) => row[0].day),
    ['2026-11-01', '2026-12-01', '2027-01-01'],
  );
  assert.deepEqual(
    rows.map((row) => row.length),
    [30, 31, 31],
  );
});

test('52주와 이전에 공유한 날짜 링크가 열리는 범위를 확인한다', () => {
  const today = '2026-12-16';
  const weeks = calendar(today, 'year');
  assert.equal(weeks.length, 52);
  assert.equal(weeks[0][0].weekday, 0);
  assert.equal(weeks[51][3].day, today);
  assert.equal(selectedPeriod(today, null, '2026-11-26'), 'quarter');
  assert.equal(selectedPeriod(today, null, '2026-05-01'), 'year');
  assert.equal(selectedPeriod(today, null, '2023-01-01'), 'all');
  assert.equal(rangeStart(today, 'all'), '');
});
// #endregion
