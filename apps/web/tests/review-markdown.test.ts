import assert from 'node:assert/strict';
import test from 'node:test';
import { renderReviewMarkdown } from '../src/features/reader/review-markdown.ts';

// #region 학습 대화 렌더링
test('시간축의 개행과 들여쓰기를 보존하고 목록과 인라인 코드를 구분한다', () => {
  const diagram = '[Task A]  [Task B]\n  30ms      80ms';
  const html = renderReviewMarkdown(['첫 줄', '둘째 줄', '```', diagram, '```', '- `INP`'].join('\n'));
  assert.ok(html.includes('<pre><code>' + diagram + '\n</code></pre>'));
  assert.match(html, /첫 줄<br>\n둘째 줄/);
  assert.ok(html.includes('<li><code>INP</code></li>'));
});

test('일반 표와 언어 없이 감싼 표는 표로, 언어가 지정된 예시는 코드로 표시한다', () => {
  const table = '작업 | 시간\n-- | --\nA | 30ms';
  for (const text of [table, '```\n' + table + '\n```']) {
    assert.ok(renderReviewMarkdown(text).includes('<td>30ms</td>'));
  }
  assert.ok(renderReviewMarkdown('```md\n' + table + '\n```').includes('<pre><code'));
});

test('댓글의 HTML과 실행 가능한 링크를 활성화하지 않는다', () => {
  const html = renderReviewMarkdown('<script>alert(1)</script>\n[링크](javascript:alert)');
  assert.doesNotMatch(html, /<script|href=/);
  assert.match(html, /&lt;script&gt;/);
});
// #endregion
