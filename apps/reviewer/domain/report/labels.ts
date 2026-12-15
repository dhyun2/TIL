import { quizMetadata } from '@til/journal/quiz';
import type { Review } from '@til/journal/review';
import { labelPrefixes as prefix } from '../../config/conventions.ts';

// #region 분야와 주제 라벨 규칙

/** 저장소 라벨에서 Gemini가 참고할 주제 이름만 꺼낸다. */
export const topics = (labels: string[]) =>
  labels
    .filter((label) => label.startsWith(prefix.topic))
    .map((label) => label.slice(prefix.topic.length));

/** 자동화가 변경할 수 있는 분야·주제 라벨인지 판별한다. */
export const managedLabel = (name: string) =>
  Object.values(prefix).some((value) => name.startsWith(value));

/** 기존 주제의 대소문자를 유지하고 글 형식에 맞춰 퀴즈 분류를 보정한다. */
export function classify(review: Review, format: string | undefined, known: string[]) {
  const spelling = new Map(known.map((tag) => [tag.toLowerCase(), tag]));
  const tags = review.tags.map((tag) => spelling.get(tag.toLowerCase()) ?? tag);
  return { ...review, ...quizMetadata({ format }, review.categories, tags) };
}

/** 한 PR에 포함된 글의 분야·주제 라벨을 중복 없이 합친다. */
export function reviewLabels(entries: { result: Review }[]) {
  return [
    ...new Set(
      entries.flatMap(({ result }) => [
        ...result.categories.map((key) => prefix.category + key),
        ...result.tags.map((tag) => prefix.topic + tag),
      ]),
    ),
  ];
}
// #endregion
