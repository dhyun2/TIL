import { seoulDay } from '@til/journal/dates';
import { rangeStart, selectedPeriod } from './calendar.ts';
import { showCalendar } from './day-selection.ts';
import { normalize, recordFilter } from './search.ts';

// #region 목록 필터와 URL 동기화
const form = document.querySelector<HTMLFormElement>('[data-record-filters]');

const search = document.querySelector<HTMLInputElement>('[data-record-filters] input[name=q]')!;
const category = document.querySelector<HTMLSelectElement>(
  '[data-record-filters] select[name=category]',
)!;
const level = document.querySelector<HTMLSelectElement>('[data-record-filters] select[name=level]')!;
const results = document.querySelector<HTMLElement>('[data-filter-status]')!;
const empty = document.querySelector<HTMLElement>('[data-filter-empty]')!;

let day = '';
let today = '';
let start = '';

/** 검색마다 DOM을 다시 읽지 않도록 월별 요소와 검색 문자열을 한 번만 수집한다. */
const months = Array.from(document.querySelectorAll<HTMLElement>('[data-record-month]'), (month) => ({
  month,
  count: month.querySelector<HTMLElement>('[data-month-count]')!,
  records: Array.from(month.querySelectorAll<HTMLElement>('[data-record]'), (entry) => ({
    entry,
    day: entry.dataset.day ?? '',
    level: entry.dataset.level ?? '미지정',
    categories: (entry.dataset.categories ?? '').split(/\s+/),
    text: normalize(`${entry.textContent} ${entry.dataset.topics}`),
  })),
}));

const counts = new Map<string, number>();
for (const { records } of months) {
  for (const record of records) counts.set(record.day, (counts.get(record.day) ?? 0) + 1);
}
// #endregion

// #region 조건 적용과 URL 복원

/** 월별 목록과 전체 글 수를 같은 검색 결과로 갱신한다. */
function applyFilters() {
  const query = normalize(search.value);
  const matches = recordFilter(day, category.value, query, level.value);

  let visible = 0;
  for (const group of months) {
    let inMonth = 0;
    for (const record of group.records) {
      record.entry.hidden = record.day < start || record.day > today || !matches(record);
      if (!record.entry.hidden) inMonth++;
    }
    group.month.hidden = inMonth === 0;
    group.count.textContent = String(inMonth);
    visible += inMonth;
  }

  results.textContent = `${visible}편`;
  empty.hidden = visible > 0;
}

/** 공유 링크나 뒤로 가기로 복원된 조건을 검색창과 달력에 적용한다. */
function readUrl() {
  const params = new URLSearchParams(location.search);
  today = seoulDay(new Date());
  const requestedDay = params.get('day') ?? '';
  day = counts.has(requestedDay) && requestedDay <= today ? requestedDay : '';
  const period = selectedPeriod(today, params.get('period'), day);
  start = rangeStart(today, period);
  showCalendar(today, period, day, counts);
  if (!form) return;
  search.value = params.get('q') || '';
  for (const select of [category, level]) {
    const requested = params.get(select.name) ?? '';
    select.value = Array.from(select.options).some((option) => option.value === requested)
      ? requested
      : '';
  }
  applyFilters();
}

/** 검색어와 분야를 현재 주소와 날짜 링크에 동일하게 반영한다. */
function withFilters(href: string) {
  const url = new URL(href);
  for (const field of [search, category, level]) {
    const value = field.value.trim();
    if (value) url.searchParams.set(field.name, value);
    else url.searchParams.delete(field.name);
  }
  return url.href;
}

/** 검색할 때는 방문 기록을 추가하지 않는다. */
function update() {
  const href = withFilters(location.href);
  if (href !== location.href) history.replaceState(history.state, '', href);
  applyFilters();
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '[data-calendar-day], [data-reset-day]',
  )) {
    link.href = withFilters(link.href);
  }
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-period]')) {
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.set('period', button.dataset.period!);
    url.searchParams.delete('day');
    url.hash = '';
    if (url.href !== location.href) history.pushState(null, '', url);
    readUrl();
  });
}

if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
  });
  search.addEventListener('input', update);
  category.addEventListener('change', update);
  level.addEventListener('change', update);
}
addEventListener('popstate', readUrl);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) readUrl();
});
readUrl();
// #endregion
