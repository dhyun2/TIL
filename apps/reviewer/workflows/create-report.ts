import { categories } from '@til/journal/categories';
import { fileExists, readNote } from '@til/journal/notes';
import { reviewNote, signature } from '../adapters/gemini/review.ts';
import { readEvent } from '../adapters/github/client.ts';
import { pullRequest } from '../adapters/github/pull-request.ts';
import { commentLimit } from '../config/conventions.ts';
import { changedNotes } from '../domain/changes.ts';
import { conversation } from '../domain/conversation/parse.ts';
import type { ReviewEvent, PullRequest, Change, Head } from '../domain/pull-request.ts';
import { formatReport, cachedReviews, type Entry } from '../domain/report/comment.ts';
import { topics, managedLabel, reviewLabels, classify } from '../domain/report/labels.ts';

// #region 첫 리뷰 생성과 PR 동기화

/** 추가·삭제·이름 변경을 반영해 PR 기준의 글과 표지 경로를 검증한다. */
function readInputs(files: Change[], pr: PullRequest, head: Head) {
  const paths = new Map(files.map((f) => [f.filename, f.status !== 'removed']));
  const renamed = new Set(files.map((f) => f.previous_filename));
  const assetExists = (path: string) => paths.get(path) ?? (!renamed.has(path) && fileExists(path));
  return changedNotes(files).map((file) => ({
    file,
    ...readNote(file.filename, pr.readBlob(head, file.sha), assetExists),
  }));
}

// #endregion

// #region 리뷰 생성과 재사용

/** 리뷰를 순차 생성해 앞 글에서 나온 주제 표기를 다음 글에도 적용한다. */
async function reviewInputs(
  inputs: ReturnType<typeof readInputs>,
  existing: string[],
  cache: ReturnType<typeof cachedReviews>,
  generate: typeof reviewNote,
) {
  let known = topics(existing);
  const entries: Entry[] = [];
  for (const { file, author, meta } of inputs) {
    const prior = cache[file.sha];
    const review = prior?.input === signature(author) ? prior : await generate(author, known);
    const result = classify(review, meta.format, known);
    known = [...new Set([...known, ...result.tags])];
    entries.push({ file, result });
  }
  return entries;
}

// #endregion

// #region 최신 PR 확인과 게시

/** PR의 최신 커밋과 대화 상태를 다시 확인한 뒤 라벨과 첫 댓글을 갱신한다. */
export async function createReport(
  event: ReviewEvent,
  pr = pullRequest(event.pull_request.number),
  generate = reviewNote,
) {
  const { head } = event.pull_request;
  const live = pr.details();
  if (live.head.sha !== head.sha) return;
  const files = pr.files();
  if (files.length !== live.changed_files) throw Error('PR 파일 목록을 완전히 읽지 못했어요.');

  const readChat = () => conversation(pr.comments(), event.repository.owner.id, []);
  const chat = readChat();
  if (chat.report && chat.finish) return;
  const notes = readInputs(files, pr, head);
  const current = pr.issueLabels().filter(managedLabel);
  if (!notes.length && !chat.report && !current.length) return;

  const existing = notes.length ? pr.repoLabels() : [];
  const entries = await reviewInputs(notes, existing, cachedReviews(chat.report), generate);
  const body = formatReport(entries, categories);
  if (body.length > commentLimit) throw Error('리뷰가 GitHub 댓글 길이 제한을 넘었어요.');
  if (pr.details().head.sha !== head.sha || (chat.report && readChat().finish)) return;
  pr.syncLabels(reviewLabels(entries), existing, current);
  if (!entries.length && chat.report) pr.remove(chat.report.id);
  else if (chat.report) pr.edit(chat.report.id, body);
  else if (entries.length) pr.comment(body);
}
if (import.meta.main) await createReport(readEvent());
// #endregion
