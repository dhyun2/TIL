import { selectDay } from './day-selection.ts';
import { normalize, recordFilter } from './search.ts';

// #region 목록 필터와 URL 동기화
const form = document.querySelector<HTMLFormElement>('[data-record-filters]');

const search = document.querySelector<HTMLInputElement>('[data-record-filters] input[name=q]')!;
const category = document.querySelector<HTMLSelectElement>(
  '[data-record-filters] select[name=category]',
)!;
const results = document.querySelector<HTMLElement>('[data-filter-status]')!;
const empty = document.querySelector<HTMLElement>('[data-filter-empty]')!;

let day = '';

/** 검색마다 DOM을 다시 읽지 않도록 월별 요소와 검색 문자열을 한 번만 수집한다. */
const months = Array.from(document.querySelectorAll<HTMLElement>('[data-record-month]'), (month) => ({
  month,
  count: month.querySelector<HTMLElement>('[data-month-count]')!,
  records: Array.from(month.querySelectorAll<HTMLElement>('[data-record]'), (entry) => ({
    entry,
    day: entry.dataset.day ?? '',
    categories: (entry.dataset.categories ?? '').split(/\s+/),
    text: normalize(`${entry.textContent} ${entry.dataset.topics}`),
  })),
}));

// #endregion

// #region 조건 적용과 URL 복원

/** 월별 목록과 전체 글 수를 같은 검색 결과로 갱신한다. */
function applyFilters() {
  const query = normalize(search.value);
  const matches = recordFilter(day, category.value, query);

  let visible = 0;
  for (const group of months) {
    let inMonth = 0;
    for (const record of group.records) {
      record.entry.hidden = !matches(record);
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
  day = selectDay(params.get('day'));
  search.value = params.get('q') || '';
  const requested = params.get('category') ?? '';
  category.value = Array.from(category.options).some((option) => option.value === requested)
    ? requested
    : '';
  applyFilters();
}

/** 현재 필터를 방문 기록에 새 항목을 추가하지 않고 주소에 반영한다. */
function update() {
  const url = new URL(location.href);
  for (const field of [search, category]) {
    const value = field.value.trim();
    if (value) url.searchParams.set(field.name, value);
    else url.searchParams.delete(field.name);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  applyFilters();
}

if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
  });
  search.addEventListener('input', update);
  category.addEventListener('change', update);
  addEventListener('popstate', readUrl);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) readUrl();
  });
  readUrl();
}
// #endregion
