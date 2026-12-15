import { readNote } from '@til/journal/notes';
import { replyToNote } from '../adapters/gemini/review.ts';
import { readEvent } from '../adapters/github/client.ts';
import { pullRequest } from '../adapters/github/pull-request.ts';
import { changedNotes } from '../domain/changes.ts';
import { messages } from '../domain/conversation/history.ts';
import { nextAction, stillAwaiting } from '../domain/conversation/next.ts';
import { conversation, formatAnswer } from '../domain/conversation/parse.ts';
import type { ReplyEvent, PullRequest } from '../domain/pull-request.ts';
import { cachedReviews } from '../domain/report/comment.ts';

// #region 학습 대화 처리

/** 소유자의 열린 PR에서 처리할 명령이 없어질 때까지 대화 상태를 다시 읽는다. */
export async function reply(
  event: ReplyEvent,
  pr: Pick<PullRequest, 'details' | 'files' | 'comment' | 'comments' | 'readBlob'> = pullRequest(
    event.issue.number,
  ),
  generate = replyToNote,
) {
  const owner = event.repository.owner.id;
  if (!owner || event.comment.user.id !== owner || !event.issue.pull_request) return;
  const initial = pr.details();
  if (initial.state !== 'open' || initial.base.ref !== 'main') return;
  const files = new Map(changedNotes(pr.files()).map((f) => [f.postId, f]));
  if (!files.size) return;
  const readChat = () => conversation(pr.comments(), owner, [...files.keys()]);
  for (;;) {
    const chat = readChat();
    const action = nextAction(chat, files);
    if (!action) return;
    if (action.comment !== undefined) {
      pr.comment(action.comment);
      if (action.done) return;
      continue;
    }
    const { request, file } = action;
    const report = cachedReviews(action.report)[file.sha];
    if (!report) throw Error('최신 리뷰가 준비된 뒤 다시 실행하세요.');
    const { author } = readNote(file.filename, pr.readBlob(initial.head, file.sha));
    const answer = await generate(author, report, messages(chat, file.postId, request.id), request.text);
    const live = pr.details();
    if (live.state !== 'open' || live.head.sha !== initial.head.sha) return;
    if (!stillAwaiting(readChat(), request)) continue;
    pr.comment(formatAnswer(request, answer));
  }
}
if (import.meta.main) await reply(readEvent());
// #endregion
