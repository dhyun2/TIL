export const quizFormat = 'fe-quiz';
export const quizTag = 'quiz';

export function quizMetadata(meta, categories, tags) {
  const quiz = meta.format === quizFormat;
  const fields = categories.filter(key => key !== quizFormat);
  const topics = tags.filter(tag => tag.toLowerCase() !== quizTag && !(quiz && tag === '퀴즈'));
  return {
    categories: quiz ? [quizFormat, ...new Set(fields)] : [...new Set(fields)],
    tags: quiz ? [quizTag, ...new Set(topics)] : [...new Set(topics)],
  };
}
