import { deepStrictEqual, equal, match } from 'node:assert/strict';
import { test } from 'node:test';
import { archivedMessages, conversation, formatAnswer, mergeReviewTurns } from './conversation.js';
import { reply } from './reply.js';

const post = '2026-12-09/04';
const second = '2026-12-09/05';
const owner = { id: 1, login: 'author' };
const bot = { id: 2, login: 'github-actions[bot]' };
const comment = (id, user, body) => ({ id, user, body });
const author = (id, body) => comment(id, owner, body);
const report = comment(10, bot, '<!-- til:gemini-study-review -->');
const answer = (id, request, body) => comment(id, bot, formatAnswer(request, body));

test('archives earlier answers and a multiline finish note, with the command removed', () => {
  const chat = conversation([
    report,
    author(20, '/답변 파티션을 늘리면?'),
    answer(21, { id: 20, postId: post }, '파티션이 달라질 수 있어요.'),
    author(30, '/마무리\r\n\r\n첫 줄\r\n둘째 줄'),
  ], owner.id, [post]);

  equal(chat.finish, 30);
  deepStrictEqual(archivedMessages(chat, post), [
    { role: 'user', text: '파티션을 늘리면?' },
    { role: 'assistant', text: '파티션이 달라질 수 있어요.' },
    { role: 'user', text: '첫 줄\n둘째 줄' },
  ]);
});

test('archives addressed learning messages before and after closing, without reopening the conversation', () => {
  const chat = conversation([
    report,
    author(20, '/답변 ' + second + ' 앞선 질문'),
    author(30, '/마무리 ' + post + '\n마지막 메모'),
    answer(31, { id: 20, postId: second }, '이미 게시된 답변'),
    author(40, '/답변 ' + post + ' 병합 전 추가 메모'),
    author(50, '일반 작업 댓글'),
    comment(60, { id: 3 }, '/답변 ' + post + ' 다른 사람의 댓글'),
  ], owner.id, [post, second]);

  deepStrictEqual(chat.requests.map(request => request.id), [20]);
  deepStrictEqual(archivedMessages(chat, post), [
    { role: 'user', text: '마지막 메모' },
    { role: 'user', text: '병합 전 추가 메모' },
  ]);
  deepStrictEqual(archivedMessages(chat, second), [
    { role: 'user', text: '앞선 질문' },
    { role: 'assistant', text: '이미 게시된 답변' },
  ]);
});

test('does not treat a lookalike as finish, or guess an ambiguous note destination', () => {
  const open = conversation([report, author(20, '/마무리처럼 적은 댓글')], owner.id, [post]);
  equal(open.finish, undefined);
  deepStrictEqual(archivedMessages(open, post), []);

  const closed = conversation([report, author(20, '/마무리 글 경로 없는 메모')], owner.id, [post, second]);
  equal(closed.finish, 20);
  deepStrictEqual(archivedMessages(closed, post), []);
  deepStrictEqual(archivedMessages(closed, second), []);
});

test('a plain finish still archives prior turns, including a manually reviewed post', () => {
  const chat = conversation([author(20, '/답변 직접 작성한 답변'), author(30, '/마무리')], owner.id, [post]);
  deepStrictEqual(archivedMessages(chat, post), [{ role: 'user', text: '직접 작성한 답변' }]);
});

test('confirms a finish with text without requesting a new AI reply', async () => {
  const comments = [report, author(20, '/답변 아직 답이 없는 내용'), author(30, '/마무리\n마지막 메모')];
  const posted = [];
  await reply({
    repository: { owner }, issue: { number: 14, pull_request: {} }, comment: comments.at(-1),
  }, {
    details: () => ({ state: 'open', base: { ref: 'main' } }),
    files: () => [{ filename: 'content/posts/' + post + '/title.md' }],
    comments: () => comments,
    comment: body => posted.push(body),
  }, () => { throw Error('마무리 후 모델 호출'); });
  equal(posted.length, 1);
  match(posted[0], /^<!-- til:finished 30 -->/);
});

test('reconciles a missing turn in order, preserving older text and avoiding duplicates on a rerun', () => {
  const older = { role: 'user', text: '이전 PR의 답변' };
  const first = { role: 'user', text: '한 줄\r\n다음 줄' };
  const answer = { role: 'assistant', text: '실제 답변' };
  const finish = { role: 'user', text: '마무리 메모' };
  const incoming = [{ ...first, text: '한 줄 \n다음 줄' }, answer, finish];
  const expected = [older, first, answer, finish];
  deepStrictEqual(mergeReviewTurns([older, first, finish], incoming), expected);
  deepStrictEqual(mergeReviewTurns(expected, incoming), expected);
});
