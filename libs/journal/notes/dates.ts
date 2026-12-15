// #region 날짜 검증과 한국 시간

/** 날짜 표기와 실제 달력 날짜가 모두 유효한지 확인한다. */
export function validDay(day: string) {
  const date = new Date(day + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(+date) && date.toISOString().startsWith(day);
}

/** 주어진 시각을 한국 날짜의 연월일 문자열로 변환한다. */
export function seoulDay(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(date);
}
// #endregion
