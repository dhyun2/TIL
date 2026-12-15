import { parse } from 'yaml';
import { z } from 'zod';

// #region 분야 설정 규격
const taxonomy = z.object({
  categories: z.record(z.object({ label: z.string().min(1), scope: z.string().min(1) })),
});

/** 분야 설정에서 화면 이름과 분류 판단 범위가 모두 있는지 검증한다. */
export function parseCategories(source: string) {
  return taxonomy.parse(parse(source)).categories;
}
// #endregion
