import siteCss from '../../styles/site.css?inline';
import { messageOf, type Preview } from '../contract';
import { api } from './api';
import { day, output, source } from './controls';

// #region 커서 동기화와 미리보기
let previewId = 0;
let timer: number;

/** 미리보기 제목과 요약을 일반 텍스트로 표시한다. */
const escape = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"]/g,
    (ch) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }) as Record<string, string>)[ch],
  );

/** 원문 커서가 가리키는 문단이 미리보기 화면 가장자리를 벗어나면 스크롤한다. */
function followCaret() {
  const doc = output.contentDocument;
  if (!doc?.scrollingElement) return;
  const offset = source.selectionDirection === 'backward' ? source.selectionStart : source.selectionEnd;
  const blocks = doc.querySelectorAll<HTMLElement>('.note-body > [data-source-start]');
  let target;
  for (const block of blocks) {
    if (Number(block.dataset.sourceStart) > offset) break;
    target = block;
  }
  if (!target) {
    doc.scrollingElement.scrollTop = 0;
    return;
  }
  const start = Number(target.dataset.sourceStart);
  const end = Number(target.dataset.sourceEnd);
  const fraction = Math.min(1, (offset - start) / Math.max(1, end - start));
  const rect = target.getBoundingClientRect();
  const height = doc.documentElement.clientHeight;
  const point = rect.top + fraction * rect.height;
  if (point < height * 0.15 || point > height * 0.85) {
    doc.scrollingElement.scrollTop += point - height / 2;
  }
}

output.addEventListener('load', followCaret);
source.addEventListener('selectionchange', followCaret);

// #endregion

// #region 미리보기 렌더링

/** 이전 글의 지연 호출과 진행 중인 응답을 무효화한다. */
export function cancelPreview() {
  ++previewId;
  clearTimeout(timer);
}

/** 제목과 요약을 이스케이프하고 스크립트가 차단된 미리보기 문서를 만든다. */
function previewPage(data: Preview, date: string) {
  return `<!doctype html><html lang="ko"><meta charset="utf-8">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src http: https: data:; style-src 'unsafe-inline'">
        <style>${siteCss} body{padding:1.25rem;background:white}.note-header{margin:0 0 1rem}.note-header h1{font-size:2rem}</style>
        <header class="note-header"><time>${escape(date)}</time><h1>${escape(data.title)}</h1><p>${escape(data.summary)}</p>${data.level ? '<span class="note-level">난이도 · ' + escape(data.level) + '</span>' : ''}</header>
        <div class="note-body prose">${data.html}</div></html>`;
}

/** 연속 입력이 멈추면 Markdown을 렌더링하고 최신 응답만 표시한다. */
export function preview() {
  const id = ++previewId;
  clearTimeout(timer);
  timer = window.setTimeout(async () => {
    try {
      const data = await api('preview', { source: source.value });
      if (id !== previewId) return;
      output.srcdoc = previewPage(data, day.value);
    } catch (err) {
      if (id === previewId) output.srcdoc = '<p>' + escape(messageOf(err)) + '</p>';
    }
  }, 150);
}
// #endregion
