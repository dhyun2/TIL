import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { categories } from '@til/journal/categories';
import { quizFormat } from '@til/journal/quiz';
import type { Review } from '@til/journal/review';
import type { Turn } from '@til/journal/review-file';
import { conversationGuide } from '../../config/conventions.ts';
import { model } from '../../config/models.ts';
import { reviewSchema, text, parseReview } from '../../domain/report/response.ts';
import { generate } from './client.ts';

// #region 학습 리뷰 요청과 재사용 조건
const guide = readFileSync(new URL('../../../../docs/study-review.md', import.meta.url), 'utf8');
const technicalCategories = Object.fromEntries(
  Object.entries(categories).filter(([key]) => key !== quizFormat),
);
const allowed = Object.keys(technicalCategories);
const schema = reviewSchema(allowed);

/** 본문·모델·기준·분야·응답 규격이 모두 같을 때만 리뷰를 재사용할 수 있도록 식별한다. */
export function signature(body: string) {
  return createHash('sha256')
    .update([model, guide, JSON.stringify(technicalCategories), JSON.stringify(schema), body].join('\0'))
    .digest('hex');
}

/** 퀴즈 표시를 제외한 분야 목록과 기존 주제를 보내고 첫 리뷰를 검증한다. */
export async function reviewNote(note: string, existing_tags: string[]) {
  const result = await generate(
    guide + '\n분야 목록\n' + JSON.stringify(technicalCategories),
    { note, existing_tags },
    schema,
  );
  return parseReview(result, allowed, signature(note));
}

/** 같은 글의 이전 대화와 첫 리뷰를 참고해 새 질문에 대한 답변을 받는다. */
export async function replyToNote(note: string, report: Review, history: Turn[], message: string) {
  const { reply } = await generate(
    conversationGuide,
    { note, report, history, message },
    { reply: text },
  );
  if (typeof reply !== 'string' || !reply.trim()) throw Error('Gemini 답변이 비었습니다.');
  return reply.trim();
}
// #endregion
