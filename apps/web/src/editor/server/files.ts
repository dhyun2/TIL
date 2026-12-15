import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { draft } from '@til/journal/draft';
import { readNote, fileExists } from '@til/journal/notes';
import { postNumbers } from '@til/journal/post-folders';
import { messageOf, type Draft, type Responses } from '../contract';

// #region 원문 읽기와 충돌 검사

/** 개발 서버의 실행 위치와 무관하게 원문 경로를 계산할 기준이다. */
export const repoRoot = fileURLToPath(new URL('../../../../../', import.meta.url));

/** 파일 변경 감지와 첨부 파일 이름에 사용할 SHA-256 값을 계산한다. */
export const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

/** 편집기 오류 메시지를 지정한 HTTP 상태로 반환한다. */
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });

/** 날짜에 속하는 글의 번호와 제목을 최신순으로 읽는다. */
export function listPosts(dayFolder: string): Responses['list']['posts'] {
  const numbers = postNumbers(dayFolder).reverse();
  if (fileExists(resolve(dayFolder, 'title.md'))) numbers.push('');
  return numbers.map((number) => {
    const file = resolve(dayFolder, number, 'title.md');
    let title;
    if (fileExists(file)) {
      try {
        title = parseFrontmatter(readFileSync(file, 'utf8')).frontmatter.title;
      } catch {
        /* 작성 중인 YAML도 편집기에서 열 수 있다. */
      }
    }
    return { number, title: title || '작성 중' };
  });
}

/** 저장된 원문과 리비전을 함께 읽고 없으면 새 초안을 돌려준다. */
export function loadNote(path: string): Draft {
  const saved = existsSync(path) ? readFileSync(path, 'utf8') : null;
  return { source: saved ?? draft(), revision: saved === null ? null : hash(saved) };
}

// #endregion

// #region 리비전 검사와 원자적 교체

/** 쓰기 실패 시 기존 원문을 남기고 임시 파일만 정리한다. */
function replaceFile(path: string, source: string) {
  const folder = dirname(path);
  mkdirSync(folder, { recursive: true });
  const temporary = resolve(folder, '.' + randomUUID() + '.tmp');
  try {
    writeFileSync(temporary, source, { flag: 'wx' });
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}
/** 규격과 리비전이 일치할 때만 임시 파일을 원문으로 교체한다. */
export function saveNote(relativePath: string, { source, revision }: Draft) {
  const path = resolve(repoRoot, relativePath);

  let note;
  try {
    note = readNote(relativePath, source, (asset) => fileExists(resolve(repoRoot, asset)));
  } catch (error) {
    return fail(messageOf(error));
  }
  const savedRevision = existsSync(path) ? hash(readFileSync(path)) : null;
  if (revision !== savedRevision)
    return fail('파일이 다른 곳에서 변경됐어요. 작성 내용을 복사한 뒤 다시 열어 주세요.', 409);
  replaceFile(path, source);
  return Response.json({ path: relativePath, title: note.meta.title, revision: hash(source) });
}
// #endregion
