import { resolve } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { validDay } from '@til/journal/dates';
import { draft } from '@til/journal/draft';
import { reservePost } from '@til/journal/post-folders';
import { isPostNumber } from '@til/journal/post-id';
import { quizFormat } from '@til/journal/quiz';
import type { APIRoute } from 'astro';
import { processor } from '../../content/markdown';
import { isDraft, newQuiz, type Preview } from '../contract';
import { repoRoot, listPosts, saveNote, loadNote, fail } from './files';
import { upload } from './images';

// #region 편집기 요청 검증과 분기
export const prerender = false;

/** 편집기 API를 같은 출처의 로컬 요청으로 제한한다. */
function isLocal(request: Request, url: URL, address: string) {
  return (
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    request.headers.get('origin') === url.origin &&
    request.headers.get('x-til-editor') === '1'
  );
}

/** 저장 전 Markdown을 원문 위치가 남도록 변환한다. */
async function preview(source: string, postId: string) {
  try {
    const { frontmatter, content } = parseFrontmatter(source, { frontmatter: 'empty-with-spaces' });
    const { code } = await processor.render(content, { frontmatter: { postId, editorPreview: true } });
    return Response.json({
      title: frontmatter.title,
      summary: frontmatter.summary,
      level: frontmatter.level,
      html: code,
    } satisfies Preview);
  } catch {
    return fail('YAML과 이미지 경로를 확인해 주세요.');
  }
}

// #endregion

// #region 요청별 처리

/** 날짜와 글 번호를 검증하고 편집기 요청을 해당 처리기로 보낸다. */
export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  if (!isLocal(request, url, clientAddress)) return fail('로컬 주소에서 편집기를 열어 주세요.', 403);
  const { searchParams: params } = url;
  const day = params.get('day') ?? '';
  if (!validDay(day)) return fail('날짜를 확인해 주세요.');
  const dayFolder = resolve(repoRoot, 'content/posts', day);
  const action = params.get('action');
  if (action === 'list') return Response.json({ posts: listPosts(dayFolder) });
  if (action === 'reserve') return Response.json({ number: reservePost(dayFolder) });
  const number = params.get('number') ?? '';
  if (isDraft(number) && action === 'load')
    return Response.json({
      source: draft('', number === newQuiz ? quizFormat : undefined),
      revision: null,
    });
  if (number && !isPostNumber(number) && !(isDraft(number) && action === 'preview'))
    return fail('글 번호를 확인해 주세요.');
  return handlePost(action, request, day, number, dayFolder);
};

/** 검증을 마친 글 경로에서만 읽기·저장·미리보기·첨부를 실행한다. */
async function handlePost(
  action: string | null,
  request: Request,
  day: string,
  number: string,
  dayFolder: string,
) {
  const postId = number ? day + '/' + number : day;
  const relativePath = 'content/posts/' + postId + '/title.md';
  const folder = resolve(dayFolder, number);
  if (action === 'upload') return upload(request, folder);
  if (action === 'load') return Response.json(loadNote(resolve(folder, 'title.md')));
  if (action !== 'preview' && action !== 'save') return fail('알 수 없는 요청입니다.');
  const data = await request.json().catch(() => null);
  if (typeof data?.source !== 'string') return fail('Markdown을 입력해 주세요.');
  return action === 'preview' ? preview(data.source, postId) : saveNote(relativePath, data);
}
// #endregion
