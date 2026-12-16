import MarkdownIt from 'markdown-it';

// #region 학습 대화 Markdown

const markdown = new MarkdownIt({ html: false, breaks: true });
const renderFence = markdown.renderer.rules.fence!;

/** 언어 지정 없이 표 하나만 감싼 과거 댓글은 표로, 그 외 코드는 원래 형태로 표시한다. */
markdown.renderer.rules.fence = (tokens, index, options, env, renderer) => {
  const fence = tokens[index];
  if (!fence.info.trim() && fence.content.includes('|')) {
    const blocks = markdown.parse(fence.content, {});
    if (
      blocks[0]?.type === 'table_open' &&
      blocks.at(-1)?.type === 'table_close' &&
      blocks.filter((block) => block.level === 0 && block.nesting === 1).length === 1
    ) {
      return renderer.render(blocks, options, env);
    }
  }
  return renderFence(tokens, index, options, env, renderer);
};

/** 대화 원문을 바꾸지 않고 빌드 시점에 HTML 태그를 이스케이프하며 렌더링한다. */
export function renderReviewMarkdown(text: string) {
  return markdown.render(text);
}
// #endregion
