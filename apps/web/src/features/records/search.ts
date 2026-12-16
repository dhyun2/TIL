// #region 검색 조건

/** 검색에 필요한 날짜, 분야와 정규화된 텍스트다. */
export interface SearchEntry {
  day: string;
  level: string;
  categories: string[];
  text: string;
}

/** 전각 문자, 대소문자, 공백 차이를 줄여 한글과 영문을 함께 검색한다. */
export function normalize(text: string) {
  return text.normalize('NFKC').toLocaleLowerCase('ko').trim().replace(/\s+/g, ' ');
}

/** 날짜, 난이도와 분야를 만족하고 검색어가 모두 들어 있는지 검사하는 함수를 만든다. */
export function recordFilter(day: string, category: string, query: string, level: string) {
  const terms = normalize(query).split(' ').filter(Boolean);
  return (record: SearchEntry) =>
    (!day || record.day === day) &&
    (!level || record.level === level) &&
    (!category || record.categories.includes(category)) &&
    terms.every((term) => record.text.includes(term));
}
// #endregion
