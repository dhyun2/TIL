import { messageOf } from '../contract';
import { api } from './api';
import { source, status, busy } from './controls';
import { dropPosition } from './drop-position';

// #region 사진 삽입

/** 파일명에서 설명을 추출하고 Markdown 링크를 깨뜨리는 문자를 제거한다. */
function imageMarkdown(name: string, path: string) {
  const alt =
    name
      .replace(/\.[^.]+$/, '')
      .replace(/[\[\]\\\r\n]/g, ' ')
      .trim() || '사진';
  return '\n\n![' + alt + '](' + path + ')\n\n';
}
/** 드롭 지점이 YAML 안이면 본문 첫 위치로 옮긴다. */
function insertionPoint(markdown: string, pointer: number) {
  const front = markdown.match(/^---[^\S\n]*\n[\s\S]*?\n---[^\S\n]*(?:\n|$)/);
  return Math.max(pointer, front?.[0].length || 0);
}
/** 파일을 놓은 위치에 업로드한 사진의 Markdown을 순서대로 삽입한다. */
export function bindImages(reserveNewPost: () => Promise<void>, changed: () => void) {
  source.ondragover = (event) => {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  source.ondrop = async (event) => {
    const images = Array.from(event.dataTransfer?.files ?? []);
    if (!images.length) return;
    event.preventDefault();
    if (source.disabled) return;
    const pointer = dropPosition(source, event.clientX, event.clientY);
    let at = insertionPoint(source.value, pointer);
    busy(true);
    try {
      await reserveNewPost();
      for (const image of images) {
        const data = await api('upload', image);
        const markdown = imageMarkdown(image.name, data.path);
        source.setRangeText(markdown, at, at, 'end');
        at += markdown.length;
        changed();
      }
    } catch (err) {
      status.textContent = messageOf(err);
    } finally {
      busy(false);
      source.focus();
    }
  };
}
// #endregion
