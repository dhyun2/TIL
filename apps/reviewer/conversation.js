import { reviewerName } from '@til/journal/review';
import { decode, plain, reportComment } from './report.js';

// GitHub 댓글은 한 목록에 섞여 온다. 숨은 표식은 답변을 원래 질문과 글 경로에 연결한다.
const answerMarker = /^<!-- til:answer (\d+) (\d{4}-\d{2}-\d{2}(?:\/\d+)?) -->\n\n/;
const hintMarker = /^<!-- til:hint (\d+) -->/;
const finishMarker = /^<!-- til:finished (\d+) -->/;
const commandPattern = /^\/(답변|마무리)(?:\s+(\d{4}-\d{2}-\d{2}(?:\/\d+)?)(?=\s|$))?(?:\s+([\s\S]+))?$/;
const normalizeText = text => text.replaceAll('\r\n', '\n').trim();
const byId = (first, second) => first.id - second.id;
const signature = '**' + reviewerName + '**\n\n';

export function formatAnswer(request, text) {
  return `<!-- til:answer ${request.id} ${request.postId} -->\n\n${signature}${plain(text)}`;
}

// 종료 확인이 게시된 뒤에는 작성자가 원래 명령을 수정해도 종료 시점을 기억한다.
function closure(commands, botComments) {
  const confirmedIds = new Set();
  for (const comment of botComments) {
    const marker = comment.body.match(finishMarker);
    if (marker) confirmedIds.add(Number(marker[1]));
  }
  const ids = [...confirmedIds, ...commands.filter(command => command.kind === '마무리').map(command => command.id)];
  const finish = ids.length ? Math.min(...ids) : undefined;
  return { finish, confirmed: confirmedIds.has(finish) };
}

function indexResponses(botComments) {
  const answers = new Map();
  const hints = new Set();
  for (const { id, body } of botComments) {
    const markdown = body.replaceAll('\r\n', '\n');
    const match = markdown.match(answerMarker);
    if (match) {
      const requestId = Number(match[1]);
      let text = markdown.slice(match[0].length);
      if (text.startsWith(signature)) text = text.slice(signature.length);
      if (!answers.has(requestId)) answers.set(requestId, []);
      answers.get(requestId).push({ id, postId: match[2], text: decode(text) });
    }
    const hint = body.match(hintMarker);
    if (hint) hints.add(Number(hint[1]));
  }
  return { answers, hints };
}

export function conversation(comments, owner, postIds) {
  const report = reportComment(comments);
  const author = comments.filter(comment => owner && comment.user.id === owner);
  const bots = comments.filter(comment => comment.user.login === 'github-actions[bot]').sort(byId);
  const commands = author.flatMap(({ id, body }) => {
    const match = normalizeText(body).match(commandPattern);
    if (!match) return [];
    const [, kind, target, text] = match;
    return [{ id, kind, target, text: text?.trim() ?? '' }];
  }).sort(byId);
  const state = closure(commands, bots);
  const { answers, hints } = indexResponses(bots);
  const archive = commands.map(command => {
    const replies = (answers.get(command.id) ?? []).filter(answer => postIds.includes(answer.postId));
    const { target } = command;
    const matches = postIds.includes(target) ? [target] : postIds.filter(id => !target || id.startsWith(target + '/'));
    const postId = replies[0]?.postId ?? (matches.length === 1 ? matches[0] : undefined);
    return { ...command, postId, replies, hinted: hints.has(command.id), answer: replies[0] };
  });
  const requests = archive.filter(request => request.kind === '답변' && (!state.finish || request.id < state.finish));
  return { report, requests, archive, ...state };
}

function collectMessages(requests, postId, before) {
  const turns = [];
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

export function messages(chat, postId, before = Infinity) {
  return collectMessages(chat.requests.filter(request => !request.hinted), postId, before);
}

// 종료는 새 AI 답변을 멈춘다. 게시에는 병합 전에 실제로 남은 학습 발언을 사용한다.
export function archivedMessages(chat, postId) {
  return chat.finish ? collectMessages(chat.archive, postId, Infinity) : [];
}

export function mergeReviewTurns(previous, incoming) {
  const comparable = text => normalizeText(text).replace(/[ \t]+(?=\n)/g, '');
  const sameTurn = (a, b) => a.role === b.role && comparable(a.text) === comparable(b.text);
  const merged = [...previous];
  let cursor = 0;
  let missing = [];
  for (const turn of incoming) {
    const existing = merged.findIndex((candidate, index) => index >= cursor && sameTurn(candidate, turn));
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
