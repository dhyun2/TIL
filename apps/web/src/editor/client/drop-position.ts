// #region 드롭 위치 측정

/** 입력창의 줄바꿈과 여백을 재현하는 투명한 측정용 요소를 만든다. */
function createMirror(field: HTMLTextAreaElement) {
  const rect = field.getBoundingClientRect();
  const style = getComputedStyle(field);
  const mirror = document.createElement('div');
  for (const key of [
    'font',
    'letterSpacing',
    'wordSpacing',
    'lineHeight',
    'tabSize',
    'textAlign',
    'textIndent',
    'direction',
    'wordBreak',
    'overflowWrap',
    'padding',
  ] as const) {
    mirror.style[key] = style[key];
  }
  Object.assign(mirror.style, {
    position: 'fixed',
    top: rect.top + field.clientTop + 'px',
    left: rect.left + field.clientLeft + 'px',
    width: field.clientWidth + 'px',
    height: field.clientHeight + 'px',
    boxSizing: 'border-box',
    whiteSpace: 'pre-wrap',
    overflow: 'hidden',
    opacity: '0',
    zIndex: '2147483647',
  });
  mirror.textContent = field.value + '\u200b';
  return mirror;
}

/** 드롭 좌표를 본문 문자 위치로 바꾸고 임시 측정 요소를 제거한다. */
export function dropPosition(field: HTMLTextAreaElement, x: number, y: number) {
  const mirror = createMirror(field);
  document.body.append(mirror);
  try {
    mirror.scrollTop = field.scrollTop;
    mirror.scrollLeft = field.scrollLeft;
    const bounds = mirror.getBoundingClientRect();
    x = Math.max(bounds.left + 1, Math.min(x, bounds.right - 1));
    y = Math.max(bounds.top + 1, Math.min(y, bounds.bottom - 1));
    const caret = document.caretPositionFromPoint?.(x, y);
    if (caret?.offsetNode === mirror.firstChild) return Math.min(caret.offset, field.value.length);
    // 표준 커서 API가 없는 이전 WebKit에서도 드롭 위치를 보존한다.
    const legacy: { caretRangeFromPoint?: (x: number, y: number) => Range | null } = document;
    const range = legacy.caretRangeFromPoint?.(x, y);
    if (range?.startContainer === mirror.firstChild)
      return Math.min(range.startOffset, field.value.length);
    return field.value.length;
  } finally {
    mirror.remove();
  }
}
// #endregion
