import { hasText } from './schema.ts';

// #region 작성자 본문과 표지 규칙

/** 코드 블록 안의 제목은 보존하고 예전 글 끝에 붙은 AI 리뷰만 제외한다. */
export function authorText(body: string) {
  const lines = body.split('\n');
  let fence: string | undefined;
  for (const [index, line] of lines.entries()) {
    if (fence) {
      const close = line.match(/^ {0,3}(`+|~+)[ \t]*$/)?.[1];
      if (close?.startsWith(fence)) fence = undefined;
    } else if (/^## AI 학습 리뷰[ \t]*$/.test(line)) {
      return lines.slice(0, index).join('\n').trim();
    } else {
      fence = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    }
  }
  return body.trim();
}

/** 첫 문단이 표지일 때 설명과 경로를 검사하고 문제가 있으면 이유를 반환한다. */
export function coverIssue(body: string, postId: string, assetExists?: (path: string) => boolean) {
  const [first] = body.split(/\n[ \t]*\n/, 1);
  if (!first.startsWith('![')) return;
  const match = first.match(/^!\[([^\n]*)\]\((.+)\)$/);
  if (!match || !hasText(match[1])) return '표지는 첫 문단에 ![사진 설명](경로) 한 줄로 작성하세요.';
  const url = match[2].trim();
  if (/^https:\/\/[^/\s]+(?:\/[^\s]*)?$/.test(url)) return;
  const invalid = '표지 경로는 ./assets/ 아래 파일 또는 HTTPS 주소로 작성하세요.';
  if (!url.startsWith('./assets/')) return invalid;
  let path;
  try {
    path = 'content/posts/' + postId + '/' + decodeURIComponent(url.slice(2));
  } catch {
    return invalid;
  }
  if (
    path.includes('\0') ||
    path.includes('\\') ||
    path.split('/').some((part) => part === '..' || part === '.')
  )
    return invalid;
  if (assetExists && !assetExists(path)) return '표지 파일을 찾을 수 없습니다: ' + path;
}

/** 빈 템플릿과 독립 이미지 이외에 공부한 내용이 있는지 검사한다. */
export function hasBody(author: string) {
  const visible = author
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .filter(
      (line) =>
        line.trim() !== '---' &&
        line.trim() !== '**평가 포인트** ·' &&
        !/^\s*!\[[^\]]*\]\([^\n]*\)\s*$/.test(line) &&
        !/^ {0,3}(?:#{1,6}(?:\s|$)|`{3,}|~{3,})/.test(line),
    );
  return Boolean(visible.join('').trim());
}
// #endregion
