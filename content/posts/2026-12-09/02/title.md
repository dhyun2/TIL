---
title: "localStorage 자동 저장이 입력을 늦추는 이유"
summary: "편집기 자동 저장을 예로 들어 저장 빈도와 한 번의 동기 호출이 메인 스레드를 점유하는 시간을 구분한다."
level: 표준
---

[원문 · DEV Community](https://dev.to/parsajiravand/localstorage-isnt-free-its-blocking-your-main-thread-nmn)

## 자동 저장할 때 왜 글자가 늦게 보일까?

텍스트 편집기에 자동 저장 기능을 추가했다고 해보자. 몇 초마다 입력한 내용을 `localStorage`에 저장하면 새로고침하거나 탭이 갑자기 닫혀도 마지막으로 저장한 초안까지 복구할 수 있다.

그런데 원문에서는 6,000단어짜리 초안을 붙여 넣자 자동 저장할 때마다 페이지가 멈칫한다. 여기서 궁금했다. **글을 쓰는 곳은 HTML의 `<textarea>`인데, JavaScript가 저장하는 동안 왜 입력까지 밀릴까?**

```js
const draft = { text: textarea.value, savedAt: Date.now() }
const serialized = JSON.stringify(draft)
localStorage.setItem('draft', serialized)
```

브라우저는 여러 스레드를 쓰지만, 페이지의 JavaScript 실행과 키 입력을 반영하는 작업, DOM 변경과 렌더링의 상당 부분은 메인 스레드가 맡는다. 위 코드에서 초안 객체를 문자열로 바꾸는 `JSON.stringify()`와 그 문자열을 저장하는 `setItem()`은 둘 다 동기 작업이다. 저장한 초안을 다시 읽어 객체로 복원할 때 쓰는 `JSON.parse()`도 마찬가지다.

가령 직렬화와 저장에 합쳐서 40ms가 걸린다고 해보자. 10ms쯤에 키를 누를 수는 있어도 메인 스레드는 남은 30ms 동안 저장 코드를 실행 중이다. 그래서 누른 글자가 뒤늦게 보일 수 있다. 미리 예약해 둔 `requestAnimationFrame` 콜백도 메인 스레드가 비어야 실행된다.

## 저장 횟수를 줄이면 해결될까?

디바운스를 걸어 마지막 입력 후 2초가 지났을 때 저장하면 타이핑하는 동안 매번 저장할 필요가 없다. 다만 저장할 때마다 초안 전체를 문자열로 바꿔 쓰는 건 그대로다. **저장 횟수는 줄어도 한 번 저장할 때 걸리던 40ms까지 짧아지는 건 아니다.**

저장 공간에도 제한이 있다. 일반적으로 `localStorage`는 오리진당 약 5MiB까지 쓸 수 있다. 한도를 넘으면 `setItem()`에서 `QuotaExceededError`가 발생한다. 용량에 여유가 있어도 한 번의 동기 작업이 길어지면 입력은 밀릴 수 있다. [MDN · 브라우저 저장 용량과 삭제 기준](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria#web_storage)

## IndexedDB를 쓰면 뭐가 달라질까?

IndexedDB는 브라우저에 내장된 비동기 데이터베이스다. Web Worker에서도 쓸 수 있고, 초안 객체를 직접 넘길 수 있다. 큰 객체를 복제하는 데는 시간이 들지만, 저장 요청을 보낸 뒤 트랜잭션이 끝날 때까지 메인 스레드가 다른 입력을 처리할 수 있다.

대신 코드가 얼마나 늘어나는지 보려고 다크 모드 설정 하나를 저장하는 경우를 비교해 봤다. `localStorage`에서는 `localStorage.setItem('theme', 'dark')` 한 줄이면 된다. IndexedDB에서는 DB 연결과 `settings` 저장소 생성까지 마쳤어도 트랜잭션을 만들고 저장소를 선택한 뒤 완료 이벤트를 받아야 한다.

```js
// IndexedDB (DB 연결이 완료된 상태)
const tx = db.transaction('settings', 'readwrite')
const store = tx.objectStore('settings')

store.put('dark', 'theme')

tx.oncomplete = () => {
  console.log('저장 완료')
}
```

같은 방식으로 초안을 저장한다면 `put()`에 `{ text, savedAt }`을 넘기고, 화면에 ‘저장됨’을 표시할 시점은 트랜잭션이 성공적으로 끝나는 `oncomplete`에서 잡을 수 있다.

## 어떤 데이터를 얼마나 자주 저장할까?

| 저장할 데이터 | 적합한 저장소 |
|---|---|
| 다크 모드 설정 | localStorage |
| 언어 설정 | localStorage |
| 기능 활성화 여부 | localStorage |
| 수천 단어의 글 자동 저장 | IndexedDB |
| 이미지, 첨부파일 | IndexedDB |

다크 모드 설정은 버튼을 누를 때 짧은 문자열 하나만 저장한다. 반면 편집기에서는 글자 하나를 추가했을 뿐인데도 자동 저장할 때마다 지금까지 쓴 글 전체를 다시 처리할 수 있다. 앞으로 자동 저장이 느리면 저장 주기와 함께 한 번에 얼마나 많은 데이터를 쓰는지도 확인해 봐야겠다.
