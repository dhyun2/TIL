import { parseFrontmatter } from '@astrojs/markdown-remark';
import { postIdOf } from '@til/journal/post-id';
import { quizMetadata } from '@til/journal/quiz';
import { readReview } from '@til/journal/review-file';
import { noteSchema } from '@til/journal/schema';
import { parseCategories } from '@til/journal/taxonomy';
import categorySource from '../../../../content/categories.yml?raw';
import { processor } from './markdown';
import { sitePath } from './paths';

// #region 원문과 리뷰 결합
const taxonomy = parseCategories(categorySource);

const schema = noteSchema(taxonomy);

/** 설정 순서를 유지한 분야 선택 목록이다. */
export const categories = Object.entries(taxonomy).map(([key, { label }]) => ({ key, label }));
const sources = import.meta.glob<string>(
  ['../../../../content/posts/*/title.md', '../../../../content/posts/*/[0-9]*/title.md'],
  { eager: true, import: 'default', query: '?raw' },
);

const reviews = import.meta.glob<string>(
  ['../../../../content/posts/*/review.md', '../../../../content/posts/*/[0-9]*/review.md'],
  { eager: true, import: 'default', query: '?raw' },
);

/** 원문과 같은 폴더의 리뷰를 결합해 화면에서 사용할 글을 만든다. */
async function renderNote([path, source]: [string, string]) {
  const id = postIdOf(path.slice('../../../../'.length));
  const day = id?.split('/')[0];
  if (!id || !day) throw new Error('기록 파일명을 확인하세요: ' + path);
  const { frontmatter, content } = parseFrontmatter(source);
  const result = schema.safeParse(frontmatter);
  if (!result.success) {
    if (import.meta.env.DEV) {
      console.warn(
        path +
          ' · 작성 중인 글을 목록에서 제외했습니다. ' +
          result.error.issues.map((issue) => issue.message).join(', '),
      );
      return null;
    }
    throw Error(path + ' · ' + result.error.message);
  }
  const meta = result.data;
  const learning = meta.learning || [];
  const options = { frontmatter: { postId: id } };
  const rendered = await processor.render(content, options);
  const sourceReview = reviews[path.replace(/title\.md$/, 'review.md')];
  const review = sourceReview ? readReview(sourceReview) : null;
  const report = review ? (await processor.render(review.body, options)).code : '';
  const classification = quizMetadata(
    meta,
    review?.categories ?? meta.categories ?? learning.map((entry) => entry.category),
    review?.tags ?? meta.tags ?? learning.map((entry) => entry.topic),
  );
  return {
    ...meta,
    id,
    day,
    url: sitePath('notes/' + id + '/'),
    body: rendered.code,
    report,
    review_thread: review?.review_thread ?? [],
    cover: rendered.metadata.frontmatter.cover as { src: string; alt: string } | undefined,
    areas: classification.categories,
    tags: classification.tags,
  };
}

// #endregion

// #region 목록 정렬과 집계

/** 번호가 큰 최신 글부터 정렬해 목록과 상세 페이지에서 공유한다. */
export const notes = (await Promise.all(Object.entries(sources).map(renderNote)))
  .filter((note) => note !== null)
  .sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }));

/** 목록과 글 상세에서 공유하는 렌더링된 공부 기록이다. */
export type Note = (typeof notes)[number];

/** 월별 글 목록을 최신순으로 유지한다. */
export const months = Object.entries(Object.groupBy(notes, (note) => note.day.slice(0, 7))).map(
  ([month, entries]) => ({ month, entries: entries ?? [] }),
);

/** 각 분야에 속하는 글을 모은다. 하나의 글은 여러 분야에 속할 수 있다. */
export const areas = categories.map((category) => ({
  ...category,
  notes: notes.filter((note) => note.areas.includes(category.key)),
}));
// #endregion
