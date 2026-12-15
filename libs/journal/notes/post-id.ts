// #region 글 경로 규칙

/** 두 자리부터 시작하는 글 번호 규칙을 확인한다. */
export const isPostNumber = (value: string) => /^(?:0[1-9]|[1-9]\d+)$/.test(value);

/** 원문 경로에서 날짜와 선택적 글 번호를 추출한다. 리뷰와 사진은 제외한다. */
export function postIdOf(path: string) {
  const match = /^content\/posts\/(\d{4}-\d{2}-\d{2})(?:\/([^/]+))?\/title\.md$/.exec(path);
  if (match && (!match[2] || isPostNumber(match[2])))
    return match[2] ? match[1] + '/' + match[2] : match[1];
}
// #endregion
