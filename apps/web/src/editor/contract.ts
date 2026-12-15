import { quizFormat } from '@til/journal/quiz';

// #region 편집기 통신 규격

/** 번호를 배정하기 전 퀴즈 선택값이다. */
export const newQuiz = 'new-' + quizFormat;

/** 아직 번호를 배정받지 않은 새 글인지 판별한다. */
export const isDraft = (number: string) => number === 'new' || number === newQuiz;

/** 편집 중인 원문과 마지막으로 확인한 저장 버전이다. */
export interface Draft {
  source: string;
  revision: string | null;
}

/** 미완성 YAML도 표시할 수 있는 미리보기 결과다. */
export interface Preview {
  title?: string;
  summary?: string;
  level?: string;
  html: string;
}

/** 요청 종류에 따라 본문이 없거나 정확히 한 개의 입력을 받는다. */
export interface Requests {
  list: [];
  reserve: [];
  load: [];
  preview: [{ source: string }];
  upload: [File];
  save: [Draft];
}

/** 편집기 클라이언트와 서버가 공유하는 동작별 응답 형식이다. */
export interface Responses {
  list: { posts: { number: string; title: string }[] };
  reserve: { number: string };
  load: Draft;
  preview: Preview;
  upload: { path: string };
  save: { path: string; title: string; revision: string };
}

/** 편집기 오류를 상태 영역에 표시할 문자열로 변환한다. */
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
// #endregion
