import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isPostNumber } from '../notes/post-id.ts';

// #region 글 폴더 조회와 번호 예약

/** 날짜 폴더의 실제 글 번호를 작은 값부터 나열한다. */
export function postNumbers(dayFolder: string) {
  if (!existsSync(dayFolder)) return [];
  return readdirSync(dayFolder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isPostNumber(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
}

/** 폴더 생성을 통해 번호를 선점하고 다른 탭이 먼저 만들었으면 다음 번호를 시도한다. */
export function reservePost(dayFolder: string) {
  mkdirSync(dayFolder, { recursive: true });
  let next = BigInt(postNumbers(dayFolder).at(-1) ?? 0) + 1n;
  for (;;) {
    const number = String(next).padStart(2, '0');
    try {
      mkdirSync(join(dayFolder, number));
      return number;
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'EEXIST') throw error;
      next++;
    }
  }
}
// #endregion
