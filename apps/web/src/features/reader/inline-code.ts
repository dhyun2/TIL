// #region 학습 대화의 인라인 코드

/** 대화에서 길이가 같은 백틱 쌍 사이만 코드 요소로 변환한다. */
export function renderInlineCode() {
  for (const field of document.querySelectorAll('[data-inline-code]')) {
    const parts = (field.textContent ?? '').split(/(`+)/);
    if (parts.length === 1) continue;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < parts.length; i++) {
      const close = i % 2 === 1 ? parts.indexOf(parts[i], i + 1) : -1;
      if (close === -1) {
        fragment.append(parts[i]);
        continue;
      }
      const code = document.createElement('code');
      const text = parts
        .slice(i + 1, close)
        .join('')
        .replace(/\r?\n/g, ' ');
      code.textContent = /^ .+ $/u.test(text) && text.trim() ? text.slice(1, -1) : text;
      fragment.append(code);
      i = close;
    }
    field.replaceChildren(fragment);
  }
}
// #endregion
