import { quizFormat } from './quiz.ts';

// #region 일반 글과 퀴즈 초안

/** 제목과 형식으로 빈 답변 또는 배운 점 섹션이 있는 글을 만든다. */
export function draft(title = '', format?: typeof quizFormat) {
  const quiz = format === quizFormat;
  return (
    [
      '---',
      'title: ' + JSON.stringify(title),
      'summary: ""',
      'level: 표준 # 기초 / 표준 / 전문',
      ...(quiz ? ['format: ' + quizFormat] : []),
      '---',
      '',
      ...(quiz
        ? ['## Q1. 문제 제목', '', '<!-- 문제와 코드 블록을 여기에 넣으세요. -->', '', '### 내 답변']
        : ['## 배운 점']),
      '',
    ].join('\n') + '\n'
  );
}
// #endregion
