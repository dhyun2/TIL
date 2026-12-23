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
/** 사진 삽입 위치가 YAML 안이면 본문 첫 위치로 옮긴다. */
function insertionPoint(markdown: string, pointer: number) {
  const front = markdown.match(/^---[^\S\n]*\n[\s\S]*?\n---[^\S\n]*(?:\n|$)/);
  return Math.max(pointer, front?.[0].length || 0);
}
/** 드롭한 위치나 붙여넣을 때 선택한 범위에 사진을 순서대로 삽입한다. */
export function bindImages(reserveNewPost: () => Promise<void>, changed: () => void) {
  source.ondragover = (event) => {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  source.ondrop = (event) => {
    const images = Array.from(event.dataTransfer?.files ?? []);
    if (!images.length) return;
    event.preventDefault();
    return insertImages(images, dropPosition(source, event.clientX, event.clientY));
  };

  source.onpaste = (event) => {
    const images = Array.from(event.clipboardData?.files ?? []).filter((file) =>
      file.type.startsWith('image/'),
    );
    if (!images.length) return;
    event.preventDefault();
    return insertImages(images, source.selectionStart, source.selectionEnd);
  };

  /** 첫 사진만 선택 영역의 본문을 대체하고 이후 사진은 바로 뒤에 붙인다. */
  async function insertImages(images: File[], start: number, end = start) {
    if (source.disabled) return;
    let at = insertionPoint(source.value, start);
    let replaceTo = Math.max(at, end);
    busy(true);
    try {
      await reserveNewPost();
      for (const image of images) {
        const data = await api('upload', image);
        const markdown = imageMarkdown(image.name, data.path);
        source.setRangeText(markdown, at, replaceTo, 'end');
        at += markdown.length;
        replaceTo = at;
        changed();
      }
    } catch (err) {
      status.textContent = messageOf(err);
    } finally {
      busy(false);
      source.focus();
    }
  }
}
// #endregion
