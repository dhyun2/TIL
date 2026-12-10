---
title: "JavaScript 이벤트 루프"
summary: "동기 코드와 마이크로태스크, 타이머의 실행 순서를 설명하는 문제."
level: 기초
format: fe-quiz
---

## Q1. 기본 개념 · JavaScript 이벤트 루프

다음 코드의 출력 순서를 말하고, 왜 그런 순서인지 설명해주세요.

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
queueMicrotask(() => console.log('D'));
console.log('E');
```

### 내 답변

```javascript
console.log('A');  //1. 동기
setTimeout(() => console.log('B'), 0); // 5. 태스크 큐
Promise.resolve().then(() => console.log('C')); // 3. 마이크로 태스크큐
queueMicrotask(() => console.log('D')); // 4. 마이크로 태스크큐
console.log('E'); //2. 동기
```

### 관련 아티클
옜날 내 블로그에 있따
[자바스크립트 이벤트 루프](https://dhyun2.tistory.com/1)
[자바스크립트 이벤트 루프와 비동기 통신의 실행 순서](https://dhyun2.tistory.com/2)
