import { z } from 'zod';
import { turnSchema } from '../reviews/turn.ts';
import { isQuiz } from './quiz.ts';

// #region 원문 YAML 규격

/** 공백 외의 내용이 있는 문자열인지 판별한다. */
export const hasText = (value: unknown): value is string =>
  typeof value === 'string' && Boolean(value.trim());

/** 비어 있는 항목을 필드 이름과 함께 안내하는 문자열 규칙을 만든다. */
const required = (name: string) => {
  const message = name + '에 비어 있지 않은 문장을 적으세요.';
  return z.string({ required_error: message, invalid_type_error: message }).refine(hasText, message);
};

/** 자동 퀴즈 태그를 제외한 글 한 편의 최대 주제 수다. */
export const maxTopics = 3;

/** 등록된 분야 목록을 주입받아 원문 상단 YAML을 검사하는 규칙을 만든다. */
export function noteSchema(categories: Record<string, unknown>) {
  const category = z
    .string()
    .refine((key) => Object.hasOwn(categories, key), '등록된 분야 키를 입력하세요.');
  return z
    .object({
      title: required('title'),
      summary: required('summary'),
      level: z
        .enum(['기초', '표준', '전문'], { message: 'level에는 기초, 표준, 전문 중 하나를 쓰세요.' })
        .optional(),
      categories: z.array(category).optional(),
      tags: z
        .array(required('tags'))
        .max(maxTopics, 'tags에는 주제를 ' + maxTopics + '개까지 쓰세요.')
        .optional(),
      learning: z.array(z.object({ category, topic: required('topic') })).optional(),
      format: z.string().refine(isQuiz, 'format에는 quiz를 쓰거나 생략하세요.').optional(),
      example: z.boolean({ invalid_type_error: 'example에는 true 또는 false를 쓰세요.' }).optional(),
      review_thread: z.array(turnSchema).optional(),
    })
    .strict('지원하지 않는 YAML 항목이 있습니다.');
}

/** 검증된 원문 상단 YAML의 구조다. */
export type NoteMeta = z.infer<ReturnType<typeof noteSchema>>;
// #endregion
