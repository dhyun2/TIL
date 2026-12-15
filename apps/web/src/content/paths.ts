import { statSync } from 'node:fs';

// #region 사이트와 첨부 경로
export { repository } from '@til/journal/site';

/** 배포 기본 경로를 기준으로 사이트 내부 링크를 만든다. */
export const sitePath = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path;

const images: Record<string, string> = import.meta.env.DEV
  ? {}
  : import.meta.glob<string>(
      ['../../../../content/posts/*/assets/**/*', '../../../../content/posts/*/*/assets/**/*'],
      {
        eager: true,
        import: 'default',
        query: '?url',
      },
    );

/** 개발 중에는 원본 파일을, 배포 시에는 빌드된 이미지의 주소를 돌려준다. */
export function imageUrl(path: string, postId: string) {
  if (!path.startsWith('./assets/')) return path;
  if (import.meta.env.DEV) {
    // 실행 중 첨부된 사진도 파일 시스템에서 바로 찾는다.
    const assets = new URL('../../../../content/posts/' + postId + '/assets/', import.meta.url);
    const file = new URL(path.slice('./assets/'.length), assets);
    if (file.href.startsWith(assets.href) && statSync(file, { throwIfNoEntry: false })?.isFile()) {
      return '/@fs' + file.pathname;
    }
  } else {
    const url = images['../../../../content/posts/' + postId + '/' + path.slice(2)];
    if (url) return url;
  }
  throw new Error('이미지 파일을 찾을 수 없습니다: ' + path);
}
// #endregion
