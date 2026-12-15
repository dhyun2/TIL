// #region 모델 선택과 재시도 정책
const primary = 'gemini-3.1-flash-lite';

/** Actions 변수로 덮어쓸 수 있는 첫 요청 모델이다. */
export const model = process.env.GEMINI_MODEL || primary;
const fallback = model === primary ? 'gemini-3.8-flash' : primary;

/** 모델 한 번 호출에 허용하는 시간이다. */
export const requestTimeoutMs = 300_000;

/** 전체 재시도에 배정한 시간으로, 남은 시간은 PR 게시에 사용한다. */
export const budgetMs = 12 * 60_000;

/** 재시도 순서와 각 요청 직전에 기다릴 밀리초를 정한다. */
export const attempts = [
  { name: model, waitMs: 0 },
  { name: model, waitMs: 10_000 },
  { name: fallback, waitMs: 30_000 },
  { name: model, waitMs: 60_000 },
];
// #endregion
