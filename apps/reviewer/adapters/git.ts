import { execFileSync } from 'node:child_process';

// #region 병합 이력과 글 버전 확인

/** 기준 커밋에 저장된 파일 모드와 객체 해시를 읽는다. */
const treeEntry = (ref: string, path: string) =>
  execFileSync('git', ['ls-tree', ref, '--', path], { encoding: 'utf8' }).trim();

/** 병합 당시와 현재 파일이 같은 경우에만 리뷰를 저장할 원문 해시를 돌려준다. */
export function mergedBlob(commit: string, path: string) {
  const entry = treeEntry(commit, path);
  if (!entry || entry !== treeEntry('HEAD', path)) return;
  const sha = entry.match(/^100(?:644|755) blob ([0-9a-f]+)\t/)?.[1];
  if (!sha) throw Error(path + ' · 일반 Markdown 파일이 필요합니다.');
  return sha;
}

/** 첫 부모 이력에서 글을 수정한 커밋과 함께 푸시된 전체 커밋을 구분한다. */
export function pushedCommits(before: string, after: string) {
  const range = /^0+$/.test(before) ? after : before + '..' + after;
  const log = (...args: string[]) =>
    execFileSync('git', ['log', '--first-parent', '--reverse', '--format=%H', range, ...args], {
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .filter(Boolean);
  const touched = log('--', ':(glob)content/posts/*/title.md', ':(glob)content/posts/*/*/title.md');
  return { touched, pushed: new Set(touched.length ? log() : []) };
}
// #endregion
