import type { Change } from '../pull-request.ts';
import type { Chat, Request } from './parse.ts';

// #region 다음 댓글 결정

/** 마무리를 확인하고 마지막 메모를 연결할 글이 불분명하면 경로 예시를 덧붙인다. */
function finishComment(chat: Chat, firstId: string) {
  const final = chat.archive.find((command) => command.id === chat.finish);
  const hint =
    final?.text && !final.postId
      ? '\n\n마무리 글을 저장하려면 `/마무리 ' +
        firstId +
        ' 마지막 메모`처럼 글 경로를 붙여 다시 남겨 주세요.'
      : '';
  return (
    '<!-- til:finished ' +
    chat.finish +
    ' -->\n\n학습 대화를 마쳤어요. 병합하면 마무리 메모와 대화를 해당 글에 저장해요.' +
    hint
  );
}

/** 응답 생성 도중 질문이 수정되거나 대화가 끝났는지 확인한다. */
export function stillAwaiting(chat: Chat, original: Request) {
  if (chat.finish) return false;
  const latest = chat.requests.find((request) => request.id === original.id);
  return (
    latest &&
    !latest.answer &&
    !latest.hinted &&
    latest.postId === original.postId &&
    latest.text === original.text
  );
}

/** 댓글 상태에서 다음 답변 대상이나 안내 문구를 결정한다. 처리할 일이 없으면 종료한다. */
export function nextAction(chat: Chat, files: Map<string, Change & { postId: string }>) {
  const [firstId] = files.keys();
  if (!chat.report) return;
  if (chat.finish)
    return chat.confirmed ? undefined : { comment: finishComment(chat, firstId), done: true };
  const request = chat.requests.find((r) => !r.answer && !r.hinted);
  if (!request) return;
  const file = request.postId && files.get(request.postId);
  if (!file || !request.text) {
    return {
      comment:
        '<!-- til:hint ' +
        request.id +
        ' -->\n\n답변할 글과 내용을 함께 적어 주세요. 예: `/답변 ' +
        firstId +
        ' 확인한 내용`',
      done: false,
    };
  }
  return { file, request, report: chat.report };
}
// #endregion
