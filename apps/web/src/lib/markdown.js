import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { imageUrl } from './paths';

function noteMarkdown() {
  return (tree, file) => {
    const first = tree.children[0];
    const image = first?.type === 'paragraph' && first.children.length === 1 && first.children[0];
    if (image?.type === 'image') {
      file.data.astro.frontmatter.cover = { src: imageUrl(image.url, file.data.astro.frontmatter.postId), alt: image.alt || '' };
    }
    function resolveImages(node) {
      if (node.type === 'image' || node.type === 'definition') node.url = imageUrl(node.url, file.data.astro.frontmatter.postId);
      node.children?.forEach(resolveImages);
    }
    resolveImages(tree);

    if (file.data.astro.frontmatter.editorPreview) {
      // Wrapping the block keeps its source range intact through syntax highlighting.
      tree.children = tree.children.flatMap(block => {
        const { start, end } = block.position;
        return [
          { type: 'html', value: `<div data-source-start="${start.offset}" data-source-end="${end.offset}">` },
          block,
          { type: 'html', value: '</div>' },
        ];
      });
    }
  };
}

export const processor = await createMarkdownProcessor({ remarkPlugins: [noteMarkdown] });
