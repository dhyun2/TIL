import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { seoulDay } from '../notes/dates.ts';
import { draft } from '../notes/draft.ts';
import { quizFormat } from '../notes/quiz.ts';
import { reservePost } from '../storage/post-folders.ts';

// #region 새 공부 글 만들기
const args = process.argv.slice(2);
const format = ['--quiz', '--fe-quiz'].includes(args[0]) ? quizFormat : undefined;
if (format) args.shift();

/** 명령행 제목이 없으면 대화형 터미널에서만 입력을 받는다. */
async function readTitle() {
  if (args.length) return args.join(' ').trim();
  if (!process.stdin.isTTY) return '';
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await input.question('글 제목 › ')).trim();
  } finally {
    input.close();
  }
}

const title = await readTitle();
if (!title) {
  console.error('글 제목을 입력하세요. 예: pnpm new "브라우저 캐시 이해하기"');
  process.exitCode = 1;
} else {
  const day = seoulDay(new Date());
  const dayFolder = new URL('../../../content/posts/' + day + '/', import.meta.url);
  const number = reservePost(fileURLToPath(dayFolder));
  const folder = new URL(number + '/', dayFolder);
  await mkdir(new URL('assets/', folder));
  await writeFile(new URL('title.md', folder), draft(title, format), { flag: 'wx' });
  console.log('새 글을 만들었어요. 요약과 본문을 채워 주세요.');
  console.log('content/posts/' + day + '/' + number + '/title.md');
}
// #endregion
