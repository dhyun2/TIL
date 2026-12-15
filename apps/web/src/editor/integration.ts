import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

// #region 개발 전용 경로 등록
/** 정적 빌드에 편집기와 파일 쓰기 API가 남지 않도록 개발 중에만 주입한다. */
export default {
  name: 'local-note-editor',
  hooks: {
    'astro:config:setup'({ command, injectRoute }) {
      if (command !== 'dev') return;
      for (const [pattern, file] of [
        ['/write', 'Write.astro'],
        ['/write/api', 'server/api.ts'],
      ]) {
        injectRoute({ pattern, entrypoint: fileURLToPath(new URL(file, import.meta.url)) });
      }
    },
  },
} satisfies AstroIntegration;
// #endregion
