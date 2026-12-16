import { calendar, periods, type Period } from './calendar.ts';

// #region 달력과 날짜 링크
const plot = document.querySelector<HTMLElement>('[data-plot]')!;
const reset = document.querySelector<HTMLAnchorElement>('[data-reset-day]')!;

/** 선택한 검색어와 분야는 날짜 이동 후에도 유지한다. */
function archiveUrl(period: Period, day = '') {
  const url = new URL(location.href);
  url.searchParams.set('period', period);
  if (day) url.searchParams.set('day', day);
  else url.searchParams.delete('day');
  url.hash = 'notes';
  return url.href;
}

/** 달력의 각 칸에 날짜와 글 수를 표시하고 기록이 있는 날만 링크로 만든다. */
export function showCalendar(
  today: string,
  period: Period,
  selected: string,
  counts: Map<string, number>,
) {
  const yearly = period === 'year' || period === 'all';
  const range = yearly ? 'year' : period;
  document.querySelectorAll<HTMLButtonElement>('[data-period]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.period === range));
  });
  const title = periods[period] + ' 기록';
  document.querySelector('#archive-title')!.textContent = selected
    ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(selected),
      ) + ' 기록'
    : title;
  reset.hidden = !selected && period === 'all';
  reset.href = archiveUrl(selected ? period : 'all');
  reset.textContent = selected ? title + ' 보기' : '모든 기록 보기';

  let total = 0;
  let posts = 0;
  plot.closest<HTMLElement>('.calendar-body')!.dataset.range = range;
  plot.className = 'plot';
  plot.replaceChildren();
  const caption = document.querySelector<HTMLElement>('[data-month-caption]')!;
  caption.hidden = range !== 'month';
  caption.textContent = Number(today.slice(5, 7)) + '월';
  const axes = document.createElement('div');
  axes.className = 'axes';
  for (const label of ['', '일', '월', '화', '수', '목', '금', '토']) {
    axes.append(Object.assign(document.createElement('small'), { textContent: label }));
  }
  plot.append(axes);
  for (const [index, days] of calendar(today, range).entries()) {
    const row = document.createElement('div');
    row.className = 'week';
    const label = document.createElement('small');
    if (range === 'month') {
      label.textContent = index + 1 + '주';
    } else {
      const first = days.find(({ day }) => day.endsWith('-01') && day <= today);
      if (first) label.textContent = Number(first.day.slice(5, 7)) + '월';
    }
    row.append(label);
    for (const { day, weekday } of days) {
      const count = day <= today ? (counts.get(day) ?? 0) : 0;
      const cell = document.createElement(count ? 'a' : 'span');
      cell.className = 'day';
      cell.title = day + ' · ' + count + '편';
      if (day === today) cell.classList.add('today');
      if (day > today) cell.classList.add('future');
      cell.style.gridRow = String(weekday + 2);
      if (cell instanceof HTMLAnchorElement) {
        total++;
        posts += count;
        cell.classList.add('marked');
        cell.dataset.level = String(Math.min(count, 5));
        cell.dataset.calendarDay = day;
        cell.href = archiveUrl(period, selected === day ? '' : day);
        cell.setAttribute('aria-label', cell.title + (selected === day ? ' 선택 해제' : ' 보기'));
        if (selected === day) cell.setAttribute('aria-current', 'date');
      }
      row.append(cell);
    }
    plot.append(row);
  }
  document.querySelector('[data-summary-period]')!.textContent = periods[range];
  document.querySelector('[data-days-count]')!.textContent = total + '일';
  document.querySelector('[data-posts-count]')!.textContent = posts + '편';
  if (yearly && plot.parentElement) {
    const scroll = plot.parentElement;
    scroll.scrollLeft = scroll.scrollWidth;
    plot.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
// #endregion
