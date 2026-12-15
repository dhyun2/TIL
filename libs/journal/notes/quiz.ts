// #region 퀴즈 형식과 자동 분류

/** 새 퀴즈의 YAML 형식과 분야 키를 정한다. */
export const quizFormat = 'quiz';

/** 기존 원문의 해시를 바꾸지 않고 예전 퀴즈 형식도 인식한다. */
export const isQuiz = (format: unknown) => format === quizFormat || format === 'fe-quiz';

/** 퀴즈에 반드시 붙는 예약 주제다. */
export const quizTag = 'quiz';

/** 기술 분류를 유지하며 퀴즈 전용 분야와 태그를 각각 한 번만 붙인다. */
export function quizMetadata(
  meta: { format?: string },
  categories: readonly string[],
  tags: readonly string[],
) {
  const quiz = isQuiz(meta.format);
  const fields = categories.filter((key) => !isQuiz(key));
  const topics = tags.filter((tag) => tag.toLowerCase() !== quizTag && !(quiz && tag === '퀴즈'));
  return {
    categories: quiz ? [quizFormat, ...new Set(fields)] : [...new Set(fields)],
    tags: quiz ? [quizTag, ...new Set(topics)] : [...new Set(topics)],
  };
}
// #endregion
