import slug from './repository.json' with { type: 'json' };

// #region 저장소와 Pages 주소

/** GitHub 계정 사이트와 프로젝트 사이트의 기본 경로를 구분한다. */
export function siteFor(slug: string) {
  if (!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+$/.test(slug) || /^\.+$/.test(slug.split('/')[1])) {
    throw Error('GitHub 저장소를 계정/저장소 형식으로 입력하세요.');
  }
  const [owner, name] = slug.split('/');
  const host = owner.toLowerCase() + '.github.io';
  const site = 'https://' + host;
  const base = name.toLowerCase() === host ? '/' : '/' + name;
  return { site, base, repository: 'https://github.com/' + slug, pages: site + base.replace(/\/$/, '') };
}

export const { site, base, repository, pages } = siteFor(slug);
// #endregion
