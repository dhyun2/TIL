// #region README 목차 범위

/** 목차 경계 밖의 작성 내용을 보존하며 사이트 링크와 글 목록을 갱신한다. */
export function renderReadme(original: string, pages: string, entries: readonly string[] = []) {
  const start = '<!-- study-index:start -->';
  const end = '<!-- study-index:end -->';
  if (
    original.split(start).length !== 2 ||
    original.split(end).length !== 2 ||
    original.indexOf(start) > original.indexOf(end)
  ) {
    throw Error('README 목차 영역을 확인하세요.');
  }
  const index = entries.join('\n') || '아직 공부 기록이 없어요.';
  const intro = original
    .slice(0, original.indexOf(start) + start.length)
    .replace(/(\[TIL · 공부 일지 바로가기 ↗\]\()[^)]+\)/, '$1' + pages + '/)')
    .replace(/(\[분야별로 둘러보기\]\()[^)]+\)/, '$1' + pages + '/growth/)');
  return intro + '\n' + index + '\n' + original.slice(original.indexOf(end));
}
// #endregion
