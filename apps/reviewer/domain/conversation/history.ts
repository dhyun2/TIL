import type { Turn } from '@til/journal/review-file';
import { normalizeText, byId, type Chat, type Request } from './parse.ts';

// #region 대화 맥락과 게시 이력

/** 지정한 글에서 기준 댓글보다 먼저 작성된 실제 발언을 시간순으로 모은다. */
function collectMessages(requests: Request[], postId: string, before: number) {
  const turns: (Turn & { id: number })[] = [];
  for (const request of requests) {
    if (request.postId !== postId || !request.text || request.id >= before) continue;
    turns.push({ id: request.id, role: 'user', text: request.text });
    for (const answer of request.replies) {
      if (answer.postId === postId && answer.id < before && answer.text.trim()) {
        turns.push({ id: answer.id, role: 'assistant', text: answer.text });
      }
    }
  }
  return turns.sort(byId).map(({ role, text }) => ({ role, text }));
}

/** 새 답변의 문맥에서 안내만 받은 요청을 제외한다. */
export function messages(chat: Chat, postId: string, before = Infinity) {
  return collectMessages(
    chat.requests.filter((request) => !request.hinted),
    postId,
    before,
  );
}

/** 마무리된 대화에서 병합 전까지의 발언을 꺼낸다. */
export function archivedMessages(chat: Chat, postId: string) {
  return chat.finish ? collectMessages(chat.archive, postId, Infinity) : [];
}

// #endregion

// #region 기존 대화 병합

/** 기존 기록의 순서와 원문을 유지하면서 빠진 발언만 끼워 넣는다. */
export function mergeReviewTurns(previous: Turn[], incoming: Turn[]) {
  const comparable = (text: string) => normalizeText(text).replace(/[ \t]+(?=\n)/g, '');
  const sameTurn = (a: Turn, b: Turn) => a.role === b.role && comparable(a.text) === comparable(b.text);
  const merged = [...previous];
  let cursor = 0;
  let missing: Turn[] = [];
  for (const turn of incoming) {
    const existing = merged.findIndex(
      (candidate, index) => index >= cursor && sameTurn(candidate, turn),
    );
    if (existing === -1) {
      missing.push(turn);
      continue;
    }
    merged.splice(existing, 0, ...missing);
    cursor = existing + missing.length + 1;
    missing = [];
  }
  return [...merged, ...missing];
}
// #endregion
