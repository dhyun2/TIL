import { fieldKeys, reviewFields, type Review } from '@til/journal/review';
import { escape } from './comment.ts';

// #region 게시용 리포트

/** 첫 리뷰를 필드 순서대로 이스케이프해 게시용 Markdown 목록을 만든다. */
export function reportBody(review: Review) {
  const lines = fieldKeys.map((key) => {
    const text = escape(review[key])
      .replace(/[{}\[\]*_\\]/g, (ch) => '&#' + ch.charCodeAt(0) + ';')
      .replace(/\s+/g, ' ')
      .trim();
    return '- **' + reviewFields[key] + '** — ' + text;
  });
  return lines.join('\n');
}
// #endregion
