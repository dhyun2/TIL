// #region 달력과 날짜 링크
const heading = document.querySelector<HTMLElement>('#archive-title')!;
const resetDay = document.querySelector<HTMLAnchorElement>('[data-reset-day]')!;
const days = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-calendar-day]'), (link) => ({
  link,
  href: link.href,
  label: link.getAttribute('aria-label') ?? '',
}));

/** 달력의 유효한 날짜만 선택하고 해제 링크와 접근성 문구를 동기화한다. */
export function selectDay(requested: string | null) {
  const cell = days.find(({ link }) => link.dataset.calendarDay === requested);
  const day = cell?.link.dataset.calendarDay || '';
  for (const { link, href, label } of days) {
    const selected = link === cell?.link;
    link.href = selected ? resetDay.href : href;
    link.setAttribute('aria-label', selected ? day + ' 선택 해제하고 모든 기록 보기' : label);
    if (selected) link.setAttribute('aria-current', 'date');
    else link.removeAttribute('aria-current');
  }
  heading.textContent = day
    ? new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(day + 'T00:00:00Z')) + ' 기록'
    : '모든 기록';
  resetDay.hidden = !day;
  return day;
}
// #endregion
