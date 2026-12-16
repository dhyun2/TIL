---
title: "JavaScript 이벤트 루프"
summary: "동기 코드와 마이크로태스크, 타이머의 실행 순서를 설명하는 문제."
level: 기초
format: quiz
---

## JavaScript 이벤트 루프

다음 코드의 출력 순서를 말하고, 왜 그런 순서인지 설명해주세요.

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
queueMicrotask(() => console.log('D'));
console.log('E');
```

**평가 포인트** · 동기 코드와 마이크로태스크, 타이머 콜백의 실행 순서를 구분하는지.

---

# 답변

<!-- 출력 순서와 그렇게 생각한 이유를 여기에 적으세요. -->
