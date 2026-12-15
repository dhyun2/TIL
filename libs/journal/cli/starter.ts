import { copyFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { siteFor } from '../config/site.ts';
import { renderReadme } from '../notes/readme.ts';

// #region 빈 일지 생성
const [target, slug] = process.argv.slice(2);
if (!target || !slug) throw Error('사용법: pnpm starter ../my-til octocat/my-til');
const { pages } = siteFor(slug);
const destination = resolve(target);

const files = globSync([
  '.github/pull_request_template.md',
  '.github/workflows/*.yml',
  '.gitignore',
  'AGENTS.md',
  '가이드.md',
  'docs/**/*.{md,mmd}',
  '.prettierrc.json',
  'tsconfig.json',
  'apps/web/tsconfig.json',
  'content/categories.yml',
  'package.json',
  'pnpm-*.yaml',
  'apps/*/package.json',
  'apps/web/astro.config.ts',
  'apps/web/public/favicon.svg',
  'apps/web/src/**/*.{ts,css,astro}',
  'apps/reviewer/{config,domain,adapters,workflows}/**/*.ts',
  'libs/journal/{config,notes,reviews,storage,cli}/**/*.ts',
  'libs/journal/package.json',
]);
const readme = renderReadme(readFileSync('README.md', 'utf8'), pages);
mkdirSync(destination);
for (const file of files) {
  const output = resolve(destination, file);
  mkdirSync(dirname(output), { recursive: true });
  copyFileSync(file, output);
}
writeFileSync(resolve(destination, 'libs/journal/config/repository.json'), JSON.stringify(slug) + '\n');
writeFileSync(resolve(destination, 'README.md'), readme);
console.log(
  destination + ' 생성 완료. 가이드.md를 열고 pnpm install --frozen-lockfile 후 pnpm dev를 실행하세요.',
);
// #endregion
