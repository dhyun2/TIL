// #region 첫 리뷰 항목과 표시 순서

/** PR과 뷰어에 공통으로 표시할 리뷰어 이름이다. */
export const reviewerName = '아티클메이트';

/** 리뷰 필드의 키와 한국어 제목, 출력 순서를 한 곳에서 정한다. */
export const reviewFields = {
  understood: '확인된 이해',
  follow_up: '더 확인할 부분',
  question: '점검 질문',
};

/** 첫 리뷰가 반드시 포함해야 하는 항목의 키다. */
export type ReviewField = keyof typeof reviewFields;

/** 모델 검증과 두 렌더러가 공유하는 필드 순서다. */
export const fieldKeys = Object.keys(reviewFields) as ReviewField[];

/** 모델 응답 검증을 마친 첫 리뷰와 입력 식별자다. */
export type Review = Record<ReviewField, string> & {
  categories: string[];
  tags: string[];
  input: string;
};
// #endregion
