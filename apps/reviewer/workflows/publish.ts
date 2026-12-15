import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { readNote } from '@til/journal/notes';
import { quizMetadata } from '@til/journal/quiz';
import type { Review } from '@til/journal/review';
import { readReview, writeReview, type Turn } from '@til/journal/review-file';
import { reviewNote } from '../adapters/gemini/review.ts';
import { mergedBlob, pushedCommits } from '../adapters/git.ts';
import { github, readEvent } from '../adapters/github/client.ts';
import { pullRequest } from '../adapters/github/pull-request.ts';
import { changedNotes } from '../domain/changes.ts';
import { archivedMessages, mergeReviewTurns } from '../domain/conversation/history.ts';
import { conversation } from '../domain/conversation/parse.ts';
import type { MergedPull, MergeEvent, PushEvent } from '../domain/pull-request.ts';
import { cachedReviews } from '../domain/report/comment.ts';
import { topics } from '../domain/report/labels.ts';
import { reportBody } from '../domain/report/markdown.ts';

// #region 병합 리뷰 게시

/** 글 한 편의 게시 기준과 첫 리뷰를 구하는 방법이다. */
interface Publication {
  path: string;
  commit: string;
  archived: Turn[];
  resolveReview: (sha: string, author: string) => Promise<Review>;
}

/** 병합된 원문과 일치하는 리뷰를 저장하고 이전 리포트와 대화를 보존한다. */
async function publishNote({ path, commit, archived, resolveReview }: Publication) {
  const sha = mergedBlob(commit, path);
  if (!sha) return;
  const output = path.replace(/title\.md$/, 'review.md');
  if (lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink())
    throw Error('review.md는 일반 파일이어야 합니다.');
  const previous = existsSync(output) ? readReview(readFileSync(output, 'utf8')) : null;
  const savedTurns = previous?.review_thread ?? [];

  if (previous?.source === sha && previous?.merge === commit) {
    const turns = mergeReviewTurns(savedTurns, archived);
    if (turns.length !== savedTurns.length) {
      const { body, ...meta } = previous;
      writeFileSync(output, writeReview({ ...meta, review_thread: turns }, body));
    }
    return;
  }

  const { author, meta: noteMeta } = readNote(path, readFileSync(path, 'utf8'));
  const result = await resolveReview(sha, author);
  const meta = {
    source: sha,
    merge: commit,
    ...quizMetadata(noteMeta, result.categories, result.tags),
    review_thread: [...savedTurns, ...archived],
  };
  writeFileSync(output, writeReview(meta, previous?.body || reportBody(result)));
}

/** 병합 시각 이전 댓글을 읽어 글마다 첫 리뷰와 마무리된 대화를 게시한다. */
export async function publish(
  event: MergeEvent,
  pr = pullRequest(event.pull_request.number),
  generate = reviewNote,
) {
  const merged = event.pull_request;
  const files = pr.files();
  if (files.length >= 3000 && files.length !== pr.details().changed_files)
    throw Error('PR 파일 목록이 잘렸습니다.');
  const notes = changedNotes(files);
  if (!notes.length) return;
  const comments = pr.comments().filter((c) => !merged.merged_at || c.created_at <= merged.merged_at);
  const postIds = notes.map((file) => file.postId);
  const chat = conversation(comments, event.repository.owner.id, postIds);
  const cache = cachedReviews(chat.report);
  let knownTags: string[] | undefined;
  for (const { filename, postId } of notes) {
    await publishNote({
      path: filename,
      commit: merged.merge_commit_sha,
      archived: archivedMessages(chat, postId),
      resolveReview: async (sha, author) =>
        cache[sha] ?? generate(author, (knownTags ??= topics(pr.repoLabels()))),
    });
  }
}

// #endregion

// #region 푸시 단위 중복 제거

/** 푸시 범위에 실제로 포함된 병합 PR만 한 번씩 처리한다. */
export async function publishPush(event: PushEvent, api = github, publishReview = publish) {
  if (!event.after) return;
  const { pushed, touched } = pushedCommits(event.before, event.after);
  const published = new Set<number>();
  for (const sha of touched) {
    const pulls = api<MergedPull[]>(
      'repos/' + event.repository.full_name + '/commits/' + sha + '/pulls?per_page=100',
      { paginate: true },
    );
    for (const pr of pulls) {
      if (
        !pr.merged_at ||
        pr.base.ref !== 'main' ||
        !pushed.has(pr.merge_commit_sha) ||
        published.has(pr.number)
      )
        continue;
      await publishReview({ repository: event.repository, pull_request: pr });
      published.add(pr.number);
    }
  }
}

if (import.meta.main) await publishPush(readEvent());
// #endregion
