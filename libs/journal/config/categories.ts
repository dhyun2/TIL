import { readFileSync } from 'node:fs';
import { parseCategories } from '../notes/taxonomy.ts';

// #region 분야 설정 읽기
const source = new URL('../../../content/categories.yml', import.meta.url);

/** 검증과 분류에 사용하는 분야 목록이다. */
export const categories = parseCategories(readFileSync(source, 'utf8'));
// #endregion
