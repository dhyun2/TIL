import { reviewerName, reviewFields, fieldKeys, type Review } from '@til/journal/review';
import { botLogin } from '../../config/conventions.ts';
import type { Comment, Change } from '../pull-request.ts';

// #region 첫 리뷰 댓글 형식과 결과 복원

/** 변경된 원문과 해당 버전의 리뷰 결과를 묶는다. */
export interface Entry {
  file: Change;
  result: Review;
}

/** 이전 PR 리뷰를 찾아 갱신하는 고정 표식이다. */
export const marker = '<!-- til:gemini-study-review -->';

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** HTML에서 특별한 의미가 있는 문자를 일반 텍스트로 표시한다. */
export const escape = (value: string) => value.replace(/[&<>"']/g, (ch) => entities[ch]);

/** 사용자 입력이 PR 댓글의 HTML이나 멘션으로 해석되지 않게 한다. */
export const plain = (value: string) => escape(value).replaceAll('@', '＠');

/** 봇이 기록한 문자 참조만 원문으로 되돌린다. */
export const decode = (value: string) =>
  value.replace(
    /&(?:amp|lt|gt|quot|#39);/g,
    (entity) => Object.keys(entities).find((ch) => entities[ch] === entity) ?? entity,
  );

/** GitHub Actions가 게시한 첫 리뷰 댓글을 찾는다. */
export function reportComment(comments: Comment[]) {
  return comments.find((c) => c.user.login === botLogin && c.body.startsWith(marker));
}

/** 댓글의 숨은 결과에서 원문 해시별 리뷰를 꺼낸다. */
export function cachedReviews(comment?: Comment): Record<string, Review> {
  const encoded = comment?.body.match(/<!-- til:results ([A-Za-z0-9+/=]+) -->/)?.[1];
  return encoded ? JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')) : {};
}

// #endregion

// #region 첫 리뷰 댓글 렌더링

/** 여러 글의 첫 리뷰와 재사용할 결과를 한 댓글에 담는다. */
export function formatReport(entries: Entry[], categories: Record<string, { label: string }>) {
  const sections = entries.map(({ file, result }) => {
    const labels = result.categories.map((key) => categories[key].label);
    return [
      '<h3><code>' + plain(file.filename) + '</code></h3>',
      '<p>분야 · ' +
        plain(labels.join(', ') || '미분류') +
        '<br>주제 · ' +
        plain(result.tags.join(', ') || '없음') +
        '</p>',
      ...fieldKeys.map(
        (key) => '<p><strong>' + reviewFields[key] + '</strong> · ' + plain(result[key]) + '</p>',
      ),
    ].join('\n\n');
  });
  const snapshot = Object.fromEntries(entries.map(({ file, result }) => [file.sha, result]));
  const encoded = Buffer.from(JSON.stringify(snapshot)).toString('base64');
  const help =
    '저장소 소유자는 이 PR의 Conversation에 `/답변 내용`으로 대화를 이어갈 수 있어요. 글이 여러 편이면 글 경로를 붙여 `/답변 YYYY-MM-DD/01 내용`처럼 쓰세요. `/마무리` 뒤에 마지막 메모를 적을 수 있어요. 병합하면 메모와 대화가 해당 글에 저장돼요.';
  return [
    marker,
    '## ' + reviewerName + ' 학습 리뷰',
    ...sections,
    help,
    '<!-- til:results ' + encoded + ' -->',
  ].join('\n\n');
}
// #endregion
