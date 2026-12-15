import tailwind from '@tailwindcss/vite';
import { site, base } from '@til/journal/site';
import { defineConfig } from 'astro/config';
import localEditor from './src/editor/integration.ts';

// #region 정적 사이트와 로컬 편집기 설정
/** 사이트 공통 경로와 개발 전용 경로, Tailwind 빌드를 연결한다. */
export default defineConfig({
  integrations: [localEditor],
  site,
  base,
  trailingSlash: 'always',
  vite: { plugins: [tailwind()], ssr: { external: ['@til/journal'] }, build: { assetsInlineLimit: 0 } },
});
// #endregion
