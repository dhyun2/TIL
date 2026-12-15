import { statSync } from 'node:fs';
import { parse } from 'yaml';
import { categories } from '../config/categories.ts';
import { authorText, coverIssue, hasBody } from '../notes/body.ts';
import { validDay } from '../notes/dates.ts';
import { postIdOf } from '../notes/post-id.ts';
import { noteSchema } from '../notes/schema.ts';

// #region 원문 읽기와 유효성 검사
const schema = noteSchema(categories);

/** 경로가 실제 일반 파일을 가리키는지 확인한다. */
export const fileExists = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

/** 맨 앞의 YAML 경계만 인식하고 본문의 구분선은 보존한다. */
function splitMarkdown(markdown: string) {
  const parts = markdown
    .replaceAll('\r\n', '\n')
    .match(/^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)([\s\S]*)/m);
  if (!parts || parts.index !== 0) throw Error('파일 맨 위 YAML을 --- 두 줄로 감싸세요.');
  return { header: parts[1], body: parts[2] };
}

/** 원문 경로와 YAML, 본문, 표지를 검사해 리뷰에 필요한 메타데이터와 작성자 본문을 반환한다. */
export function readNote(path: string, markdown: string, assetExists?: (path: string) => boolean) {
  const postId = postIdOf(path);
  if (!postId || !validDay(postId.split('/')[0]))
    throw Error('파일명은 실제 날짜의 content/posts/YYYY-MM-DD/01/title.md 형식이어야 합니다.');
  const { header, body } = splitMarkdown(markdown);
  const result = schema.safeParse(parse(header));
  const errors = result.success
    ? []
    : result.error.issues.map((issue) =>
        issue.code === 'unrecognized_keys'
          ? '지원하지 않는 YAML 항목: ' + issue.keys.join(', ')
          : [issue.path.join('.'), issue.message].filter(Boolean).join(' · '),
      );
  const author = authorText(body);
  const cover = coverIssue(author, postId, assetExists);
  if (cover) errors.push(cover);
  if (!hasBody(author)) errors.push('표지나 제목 아래에 공부한 내용을 한 줄 이상 적으세요.');
  if (!result.success || errors.length) throw Error(errors.join('\n'));
  return { meta: result.data, author };
}
// #endregion
