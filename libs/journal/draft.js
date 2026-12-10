import { quizFormat } from './quiz.js';

export function draft(title = '', format) {
  const quiz = format === quizFormat;
  return [
    '---',
    'title: ' + JSON.stringify(title),
    'summary: ""',
    'level: 표준 # 기초 / 표준 / 전문',
    ...(quiz ? ['format: ' + quizFormat] : []),
    '---',
    '',
    ...(quiz ? ['## Q1. 문제 제목', '', '<!-- 문제와 코드 블록을 여기에 넣으세요. -->', '', '### 내 답변'] : ['## 배운 점']),
    '',
  ].join('\n') + '\n';
}
