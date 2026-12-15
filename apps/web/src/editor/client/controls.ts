import { seoulDay } from '@til/journal/dates';

// #region 편집기 요소와 세션 키
export const editor = document.querySelector<HTMLElement>('.writer')!;
export const day = document.querySelector<HTMLInputElement>('#write-date')!;
export const post = document.querySelector<HTMLSelectElement>('#write-post')!;
export const source = document.querySelector<HTMLTextAreaElement>('#source')!;
export const output = document.querySelector<HTMLIFrameElement>('#rendered')!;
export const status = document.querySelector<HTMLElement>('#write-status')!;
export const save = document.querySelector<HTMLButtonElement>('#save-note')!;
export const prefix = 'til-writer:' + location.pathname + ':';
day.value = sessionStorage.getItem(prefix + 'day') || seoulDay(new Date());

/** 해당 날짜에서 마지막으로 선택한 글을 찾을 세션 키를 만든다. */
export const selectionKey = () => prefix + day.value + ':selected';

/** 글별로 초안을 분리하고 예전 날짜 전용 키도 유지한다. */
export const draftKey = () => prefix + day.value + (post.value ? '/' + post.value : '');

/** 파일 작업 중에 다른 글을 열거나 내용을 동시에 바꾸지 못하게 한다. */
export function busy(value: boolean) {
  day.disabled = post.disabled = source.disabled = save.disabled = value;
}
// #endregion
