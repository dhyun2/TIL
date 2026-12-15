import { postIdOf } from '@til/journal/post-id';
import type { Change } from './pull-request.ts';

// #region 리뷰 대상 원문 선택

/** 삭제된 파일과 첨부 파일을 제외하고 원문에 날짜와 글 번호를 연결한다. */
export function changedNotes(files: Change[]) {
  return files.flatMap((file) => {
    const postId = postIdOf(file.filename);
    return file.status !== 'removed' && postId ? [{ ...file, postId }] : [];
  });
}
// #endregion
