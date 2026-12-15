// #region 분야별 미리보기

/** 키보드와 마우스 선택에 맞춰 분야별 최근 글 패널을 전환한다. */
function bindCategories() {
  const categories = document.querySelector('[data-category-list]');
  if (!categories) return;

  const choices = Array.from(categories.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const panels = document.querySelectorAll<HTMLElement>('[data-preview-panel]');
  const selectCategory = (choice: HTMLInputElement) => {
    choice.checked = true;
    for (const panel of panels) panel.hidden = panel.dataset.previewPanel !== choice.value;
  };

  for (const choice of choices) {
    choice.addEventListener('change', () => selectCategory(choice));
    choice.labels?.[0].addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') selectCategory(choice);
    });
  }
}
bindCategories();
// #endregion
