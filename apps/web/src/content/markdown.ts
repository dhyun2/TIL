import type { RemarkPlugin } from '@astrojs/markdown-remark';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import type { Nodes, RootContent } from 'mdast';
import { imageUrl } from './paths';

// #region Markdown 표지와 미리보기 위치

/** Markdown 표지와 첨부 경로를 해석하고 미리보기에서만 원문 위치를 기록한다. */
const noteMarkdown: RemarkPlugin = () => {
  return (tree, file) => {
    const meta = file.data.astro?.frontmatter;
    if (!meta || typeof meta.postId !== 'string') return;
    const postId = meta.postId;
    const first = tree.children[0];
    const image =
      first?.type === 'paragraph' && first.children.length === 1 ? first.children[0] : undefined;
    if (image?.type === 'image') {
      meta.cover = { src: imageUrl(image.url, postId), alt: image.alt || '' };
    }
    /** 중첩된 이미지와 참조 정의의 로컬 경로를 브라우저 주소로 변환한다. */
    function resolveImages(node: Nodes) {
      if (node.type === 'image' || node.type === 'definition') node.url = imageUrl(node.url, postId);
      if ('children' in node) node.children.forEach(resolveImages);
    }
    resolveImages(tree);

    if (meta.editorPreview) {
      // 구문 강조 뒤에도 블록의 원문 위치를 유지한다.
      tree.children = tree.children.flatMap<RootContent>((block) => {
        if (!block.position) return [block];
        const { start, end } = block.position;
        return [
          {
            type: 'html',
            value: `<div data-source-start="${start.offset}" data-source-end="${end.offset}">`,
          },
          block,
          { type: 'html', value: '</div>' },
        ];
      });
    }
  };
};

export const processor = await createMarkdownProcessor({ remarkPlugins: [noteMarkdown] });
// #endregion
