import assert from 'node:assert/strict';
import test from 'node:test';
import { recordFilter } from '../src/features/records/search.ts';

// #region 기록 목록 검색
test('난이도와 날짜, 분야, 검색어를 함께 적용한다', () => {
  const record = { day: '2026-12-16', level: '기초', categories: ['quiz'], text: 'tbt와 inp' };
  const matches = recordFilter(record.day, 'quiz', 'TBT', '기초');
  assert.ok(matches(record));
  assert.ok(!matches({ ...record, level: '전문' }));
  assert.ok(!matches({ ...record, day: '2026-12-15' }));
  assert.ok(!matches({ ...record, categories: [] }));
  assert.ok(!matches({ ...record, text: 'CLS' }));
  const legacy = { ...record, level: '미지정' };
  assert.ok(recordFilter('', '', '', '')(legacy));
  assert.ok(recordFilter('', '', '', '미지정')(legacy));
});
// #endregion
