import { renderInlineCode } from './inline-code.ts';

// #region 상세 글 목차

/** 제목에 고유 주소를 부여하고 계층에 맞는 목차 링크를 붙인다. */
function linkHeading(heading: HTMLElement, index: number, list: HTMLUListElement) {
  if (!heading.id || document.getElementById(heading.id) !== heading) {
    let id = `note-section-${index + 1}`;
    while (document.getElementById(id)) id += '-';
    heading.id = id;
  }
  const link = document.createElement('a');
  link.href = '#' + encodeURIComponent(heading.id);
  link.textContent = heading.textContent.trim();
  const item = document.createElement('li');
  if (heading.tagName === 'H3') item.className = 'outline-subheading';
  item.append(link);
  list.append(item);
  return link;
}

/** 본문과 학습 리뷰 제목을 수집하고 화면 너비에 맞게 목차를 표시한다. */
function bindOutline() {
  const outline = document.querySelector<HTMLDetailsElement>('.note-outline');
  if (!outline) return;
  const headings = Array.from(
    document.querySelectorAll<HTMLElement>('.note-body :is(h2, h3), .learning-review > h2'),
  ).filter((heading) => heading.textContent.trim() && !heading.closest('blockquote, details, pre'));
  if (!headings.length) return;

  const list = outline.querySelector('ul')!;
  const links = headings.map((heading, index) => linkHeading(heading, index, list));
  const wide = matchMedia('(min-width: 60rem)');
  const setLayout = () => {
    outline.open = wide.matches;
  };
  setLayout();
  wide.addEventListener('change', setLayout);
  outline.hidden = false;

  list.addEventListener('click', (event) => {
    if (!wide.matches && event.target instanceof Element && event.target.closest('a'))
      outline.open = false;
  });

  trackHeadings(headings, links);
}

// #endregion

// #region 현재 문단 추적

/** 스크롤과 화면 크기 변경을 프레임 단위로 모아 현재 목차 항목을 갱신한다. */
function trackHeadings(headings: HTMLElement[], links: HTMLAnchorElement[]) {
  let current: HTMLAnchorElement | undefined;
  let queued = false;
  const update = () => {
    queued = false;
    let index = 0;
    for (let i = 1; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top > 32) break;
      index = i;
    }
    if (
      window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
    ) {
      index = headings.length - 1;
    }
    if (links[index] === current) return;
    current?.removeAttribute('aria-current');
    current = links[index];
    current.setAttribute('aria-current', 'location');
  };
  const scheduleUpdate = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate);
  update();
}
renderInlineCode();
bindOutline();
// #endregion
