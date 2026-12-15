// #region 리뷰 라벨과 대화 규칙

/** 자동 리뷰와 대화 표식을 읽을 때 신뢰하는 봇 계정이다. */
export const botLogin = 'github-actions[bot]';

/** 자동화가 생성하고 정리하는 라벨의 접두사다. */
export const labelPrefixes = { category: '분야/', topic: '주제/' };

/** 분야와 주제 라벨의 GitHub 표시 색이다. */
export const labelColors = { category: 'D9E6FF', topic: 'ECE6FA' };

/** 한 PR 댓글에 허용할 최대 문자 수다. */
export const commentLimit = 65536;

/** 후속 대화에만 사용하는 답변 지침이다. */
export const conversationGuide =
  '학습 대화에서 작성자의 발언에 한국어로 직접 답한다. 글과 앞선 대화에서 근거를 짚고 필요할 때만 점검 질문을 하나 덧붙인다. 작성자의 발언이나 실험 결과를 만들어내지 않는다.';
// #endregion
