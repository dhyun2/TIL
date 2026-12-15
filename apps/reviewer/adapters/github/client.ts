import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// #region GitHub Actions 이벤트와 CLI

/** 실행 중인 GitHub Actions 이벤트 파일을 읽는다. */
export function readEvent<T>(): T {
  if (!process.env.GITHUB_EVENT_PATH) throw Error('GitHub 이벤트 파일 경로가 없습니다.');
  return JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
}

/** GitHub CLI에 JSON으로 요청하고 여러 페이지의 결과를 한 배열로 합친다. */
export function github<T = void>(
  path: string,
  {
    method = 'GET',
    data,
    paginate = false,
  }: { method?: string; data?: unknown; paginate?: boolean } = {},
): T {
  const args = ['api', '--method', method, path];
  if (paginate) args.push('--paginate', '--slurp');
  if (data) args.push('--input', '-');
  const output = execFileSync('gh', args, {
    encoding: 'utf8',
    input: JSON.stringify(data),
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
  if (!output) return undefined as T;
  const result = JSON.parse(output);
  return paginate ? result.flat() : result;
}
// #endregion
