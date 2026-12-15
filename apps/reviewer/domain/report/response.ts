import { fieldKeys, type Review } from '@til/journal/review';
import { maxTopics } from '@til/journal/schema';

// #region 모델 응답 규격과 검증
export const text = { type: 'string' };

/** 공통 리뷰 필드와 등록된 분야로 Gemini의 출력 규격을 만든다. */
export function reviewSchema(allowed: string[]) {
  return {
    categories: { type: 'array', items: { type: 'string', enum: allowed } },
    tags: { type: 'array', items: text, maxItems: maxTopics },
    ...Object.fromEntries(fieldKeys.map((key) => [key, text])),
  };
}

/** 외부 응답이 문자열 배열인지 확인한다. */
function strings(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string'))
    throw Error('Gemini 분류 형식 오류');
  return value;
}

/** 응답 필드를 검증하고 지원하는 분야와 라벨에 쓸 수 있는 주제만 남긴다. */
export function parseReview(value: Record<string, unknown>, allowed: string[], input: string): Review {
  const fields = Object.fromEntries(
    fieldKeys.map((key) => {
      const field = value[key];
      if (typeof field !== 'string' || !field.trim()) throw Error('Gemini 리뷰 항목 누락 · ' + key);
      return [key, field];
    }),
  ) as Pick<Review, (typeof fieldKeys)[number]>;
  const categories = strings(value.categories).filter((key) => allowed.includes(key));
  const tags = strings(value.tags)
    .map((tag) => tag.trim())
    .filter((tag) => /^[\p{L}\p{N}][\p{L}\p{N} .#+_-]{0,29}$/u.test(tag));
  return {
    ...fields,
    categories: [...new Set(categories)],
    tags: [...new Set(tags)].slice(0, maxTopics),
    input,
  };
}
// #endregion
