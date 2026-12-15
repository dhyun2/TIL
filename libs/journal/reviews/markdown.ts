import { parse, stringify } from 'yaml';
import { z } from 'zod';
import { turnSchema } from './turn.ts';

// #region 게시된 리뷰 문서 규격
const reviewHeader = z
  .object({
    source: z.string().optional(),
    merge: z.string().optional(),
    categories: z.array(z.string()),
    tags: z.array(z.string()),
    review_thread: z
      .array(turnSchema)
      .nullish()
      .transform((turns) => turns ?? []),
  })
  .passthrough();
export type { Turn } from './turn.ts';

/** 게시된 리뷰의 분류와 대화를 검증하고 첫 리포트를 분리한다. */
export function readReview(source: string) {
  const match = source.replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw Error('review.md 상단에 리뷰 메타데이터가 필요합니다.');
  const result = reviewHeader.safeParse(parse(match[1]));
  if (!result.success) throw Error('review.md의 분야·태그와 대화 형식을 확인하세요.');
  return { ...result.data, body: match[2].trim() };
}

/** 대화와 분류를 YAML로 직렬화한 뒤 기존 리포트 본문을 붙인다. */
export function writeReview(meta: z.input<typeof reviewHeader>, body: string) {
  return '---\n' + stringify(meta, { lineWidth: 0 }) + '---\n\n' + body.trim() + '\n';
}
// #endregion
