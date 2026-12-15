import { reviewerName } from '@til/journal/review';
import { botLogin } from '../../config/conventions.ts';
import type { Comment } from '../pull-request.ts';
import { decode, plain, reportComment } from '../report/comment.ts';

// #region 학습 명령과 봇 응답 해석

/** 소유자의 명령과 선택적인 글 경로다. */
interface Command {
  id: number;
  kind: string;
  text: string;
  target?: string;
}

/** 원래 요청과 연결된 봇의 실제 발언이다. */
interface Answer {
  id: number;
  text: string;
  postId: string;
}

/** 한 PR의 댓글을 해석한 현재 대화 상태다. */
export type Chat = ReturnType<typeof conversation>;

/** 응답 대상 글과 기존 답변을 연결한 소유자 명령이다. */
export type Request = Chat['archive'][number];

// GitHub 댓글은 한 목록에 섞여 온다. 숨은 표식은 답변을 원래 질문과 글 경로에 연결한다.
const answerMarker = /^<!-- til:answer (\d+) (\d{4}-\d{2}-\d{2}(?:\/\d+)?) -->\n\n/;
const hintMarker = /^<!-- til:hint (\d+) -->/;
const finishMarker = /^<!-- til:finished (\d+) -->/;
const commandPattern = /^\/(답변|마무리)(?:\s+(\d{4}-\d{2}-\d{2}(?:\/\d+)?)(?=\s|$))?(?:\s+([\s\S]+))?$/;

/** 댓글 비교에 영향을 주는 줄바꿈과 양끝 공백을 정리한다. */
export const normalizeText = (text: string) => text.replaceAll('\r\n', '\n').trim();

/** 댓글을 GitHub가 부여한 번호 순서로 비교한다. */
export const byId = (first: { id: number }, second: { id: number }) => first.id - second.id;

/** 본문·모델·기준·분야·응답 규격이 모두 같을 때만 리뷰를 재사용할 수 있도록 식별한다. */
const signature = '**' + reviewerName + '**\n\n';

/** 원래 요청과 글을 추적할 수 있는 표식을 답변 앞에 붙인다. */
export function formatAnswer(request: { id: number; postId?: string }, text: string) {
  return `<!-- til:answer ${request.id} ${request.postId} -->\n\n${signature}${plain(text)}`;
}

// 종료 확인이 게시된 뒤에는 작성자가 원래 명령을 수정해도 종료 시점을 기억한다.

/** 가장 이른 마무리 요청과 봇의 종료 확인 여부를 구한다. */
function closure(commands: Command[], botComments: Comment[]) {
  const confirmedIds = new Set<number>();
  for (const comment of botComments) {
    const marker = comment.body.match(finishMarker);
    if (marker) confirmedIds.add(Number(marker[1]));
  }
  const ids = [
    ...confirmedIds,
    ...commands.filter((command) => command.kind === '마무리').map((command) => command.id),
  ];
  const finish = ids.length ? Math.min(...ids) : undefined;
  return { finish, confirmed: finish !== undefined && confirmedIds.has(finish) };
}

/** 요청 번호별로 실제 답변과 사용법 안내를 따로 모은다. */
function indexResponses(botComments: Comment[]) {
  const answers = new Map<number, Answer[]>();
  const hints = new Set<number>();
  for (const { id, body } of botComments) {
    const markdown = body.replaceAll('\r\n', '\n');
    const match = markdown.match(answerMarker);
    if (match) {
      const requestId = Number(match[1]);
      let text = markdown.slice(match[0].length);
      if (text.startsWith(signature)) text = text.slice(signature.length);
      if (!answers.has(requestId)) answers.set(requestId, []);
      answers.get(requestId)!.push({ id, postId: match[2], text: decode(text) });
    }
    const hint = body.match(hintMarker);
    if (hint) hints.add(Number(hint[1]));
  }
  return { answers, hints };
}

// #endregion

// #region 명령과 대상 글 연결

/** 소유자의 명령을 글별 답변에 연결하고 응답 대기열과 보존할 기록을 구분한다. */
export function conversation(comments: Comment[], owner: number, postIds: string[]) {
  const report = reportComment(comments);
  const author = comments.filter((comment) => owner && comment.user.id === owner);
  const bots = comments.filter((comment) => comment.user.login === botLogin).sort(byId);
  const commands = author
    .flatMap(({ id, body }) => {
      const match = normalizeText(body).match(commandPattern);
      if (!match) return [];
      const [, kind, target, text] = match;
      return [{ id, kind, target, text: text?.trim() ?? '' }];
    })
    .sort(byId);
  const state = closure(commands, bots);
  const { answers, hints } = indexResponses(bots);
  const archive = commands.map((command) => {
    const replies = (answers.get(command.id) ?? []).filter((answer) => postIds.includes(answer.postId));
    const { target } = command;
    const matches =
      target && postIds.includes(target)
        ? [target]
        : postIds.filter((id) => !target || id.startsWith(target + '/'));
    const postId = replies[0]?.postId ?? (matches.length === 1 ? matches[0] : undefined);
    return { ...command, postId, replies, hinted: hints.has(command.id), answer: replies[0] };
  });
  const requests = archive.filter(
    (request) => request.kind === '답변' && (!state.finish || request.id < state.finish),
  );
  return { report, requests, archive, ...state };
}
// #endregion
