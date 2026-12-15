import { z } from 'zod';

// #region 학습 대화 발언 형식

/** 저장 가능한 발언의 역할과 본문을 검증한다. */
export const turnSchema = z
  .object({ role: z.enum(['user', 'assistant']), text: z.string().regex(/\S/) })
  .passthrough();

/** 게시할 학습 대화에서 한 사람이 남긴 발언이다. */
export type Turn = z.infer<typeof turnSchema>;
// #endregion
