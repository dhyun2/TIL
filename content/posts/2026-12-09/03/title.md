---
title: "탭을 전환해도 타이머는 계속 돌아갈까?"
summary: "대시보드 폴링을 예로 들어 창의 포커스와 페이지의 표시 상태가 어떻게 다른지 살펴본다."
level: 표준
---

[원문 · Your Timer Doesn't Know You Tabbed Away](https://dev.to/parsajiravand/your-timer-doesnt-know-you-tabbed-away-3cjp)

## 문제

주식 대시보드에서 2초마다 최신 가격을 가져오도록 폴링을 구현했다고 가정해 보자.

```js
let pollId = setInterval(fetchStock, 2000)
```

근데 내가 슬랙에 답장하러 다른 탭으로 넘어가면 저 타이머는 어떻게 될까? 어차피 화면에 보이지도 않는데 브라우저가 알아서 멈춰 주지 않을까?

브라우저가 백그라운드 탭의 타이머 실행 빈도를 제한하긴 함. 그렇다고 `setInterval`이 해제되는 건 아니라서 슬랙에서 4분 동안 대화하는 사이에도 주식 가격을 계속 요청할 수 있음.

내가 돌아왔을 때 궁금한 건 지금 주가인데, 그동안 화면에 보여 주지도 못할 가격을 계속 요청할 필요가 있나?

## 그럼 blur에 이벤트 리스너 걸면 되지 않나?

```js
window.addEventListener('blur', () => clearInterval(pollId))
window.addEventListener('focus', () => {
  pollId = setInterval(fetchStock, 2000)
})
```

위처럼 포커스를 잃으면 폴링을 멈추고 다시 포커스를 얻으면 시작하면 될 것 같았음.

근데 듀얼 모니터를 쓴다고 생각해 보자. 왼쪽에 슬랙을 켜 놓고 오른쪽에 주식 대시보드를 띄워 놨음. 왼쪽에서 답장하려고 입력창을 클릭하는 순간 오른쪽 창에 `blur`가 발생함.

**나는 오른쪽 화면으로 주가를 계속 보고 있는데 슬랙을 클릭했다고 주가 업데이트가 멈춰 버림.**

## 페이지가 숨겨졌는지는 어떻게 알 수 있을까?

[MDN의 Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)를 보니 사용 예시에도 대시보드가 보이지 않을 때 폴링을 멈추는 경우가 나와 있음.

페이지의 표시 상태가 바뀌면 `document`에 `visibilitychange` 이벤트가 발생함. 이때 `document.hidden`을 읽으면 현재 페이지가 숨겨져 있는지 알 수 있음.

```js
let pollId

function syncPolling() {
  clearInterval(pollId)

  if (document.hidden) return

  fetchStock()
  pollId = setInterval(fetchStock, 2000)
}

document.addEventListener('visibilitychange', syncPolling)
syncPolling()
```

처음에 `syncPolling()`을 한 번 호출하는 이유는 페이지를 처음 열었을 때도 현재 상태를 확인해야 하기 때문임. 이벤트 리스너만 걸어 놓으면 표시 상태가 바뀔 때까지 첫 요청도 안 나감.

- 같은 창에서 슬랙 탭으로 전환하면 기존 타이머를 해제하고 종료함.
- 다른 모니터의 슬랙을 클릭해도 대시보드가 그대로 보이면 폴링을 유지함.
- 주식 탭으로 돌아오면 최신 가격을 바로 가져오고 다시 2초마다 요청함.

근데 돌아왔을 때 `setInterval`만 다시 걸면 되지 않나? 그렇게 하면 첫 요청까지 2초를 더 기다려야 함. 4분 만에 돌아왔는데 그동안 4분 전 가격이 그대로 보이니 `fetchStock()`을 먼저 호출함.

참고로 `clearInterval`은 다음 요청부터 막아 줌. 이미 보낸 요청까지 취소해 주진 않음.

## 언제부터 쓸 수 있었을까?

[W3C 권고안](https://www.w3.org/TR/2013/REC-page-visibility-20131029/)이 나온 건 2013년 10월 29일임. 그럼 [MDN의 visibilitychange 문서](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event)에 적힌 2021년 4월은 뭘까? 주요 브라우저에서 이 이벤트를 두루 지원하게 된 시점임.

[MDN 호환성 데이터](https://github.com/mdn/browser-compat-data/blob/main/api/Document.json)에서 데스크톱 브라우저별로 부분 지원을 제외한 버전을 찾아봄.

| 기능 | Chrome | Edge | Firefox | Safari |
| --- | --- | --- | --- | --- |
| `document.hidden` | 33 | 12 | 18 | 7 |
| `visibilitychange` | 62 | 18 | 56 | 14.1 |

예를 들어 Chrome 33에서도 위 코드처럼 `addEventListener`로 이벤트를 받을 수 있었음. 다만 `document.onvisibilitychange`에 직접 함수를 할당하는 방식까지 지원한 건 Chrome 62부터라 그전 버전은 부분 지원으로 표시됨.

## 직접 확인해 보려면

```js
function logState(event) {
  console.log(event.type, document.hasFocus(), document.visibilityState)
}

window.addEventListener('blur', logState)
window.addEventListener('focus', logState)
document.addEventListener('visibilitychange', logState)
```

콘솔에 붙여 넣고 다른 모니터의 창을 클릭한 경우와 같은 창에서 탭을 바꾼 경우를 비교해 보면 됨. 포커스가 빠져서 `document.hasFocus()`가 `false`여도 페이지는 여전히 `visible`일 수 있음.

결국 내가 폴링을 멈추고 싶었던 시점은 다른 곳을 클릭했을 때가 아니라 **주식 대시보드가 화면에서 사라졌을 때**였음.
