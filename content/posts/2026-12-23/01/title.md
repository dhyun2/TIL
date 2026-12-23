---
title: "Playwright의 자동 대기와 예약 취소 검증"
summary: "클릭과 문구 검증이 모두 통과해도 예약이 취소되지 않을 수 있는 이유를 설명하는 문제."
level: 표준
format: quiz
---

## Playwright의 자동 대기와 예약 취소 검증

Playwright에서 `await button.click()`과 `await expect(status).toHaveText('예약 취소 완료')`는 각각 무엇을 기다리고, 무엇을 보장하지 못할까? 둘 다 통과했는데도 실제 예약은 취소되지 않을 수 있는 이유를 설명해 봐. [Playwright 자동 대기](https://playwright.dev/docs/actionability?utm_source=chatgpt.com) · [검증 문서](https://playwright.dev/docs/test-assertions?utm_source=chatgpt.com)

**평가 포인트** · 두 줄이 각각 어떤 조건을 기다리는지 구분하고, 테스트가 통과해도 예약이 그대로 남는 상황을 예로 설명할 수 있는지.

---

# 답변

로컬에서 18시 예약을 취소하면 서버가 `409`를 내려주도록 해 놨다. 근데 문제에 나온 두 줄은 다 통과했다.

## Playwright와 Locator

예약 상세에 진입해서 취소 버튼을 클릭하고 상태 문구가 바뀌는지 확인한다. 이런 E2E 테스트를 실제 브라우저에서 자동화할 수 있게 해 주는 도구가 Playwright.

```ts
const button = page.getByRole('button', { name: '예약 취소' })
const status = page.getByRole('status')

await button.click()
await expect(status).toHaveText('예약 취소 완료')
```

여기서 `button`은 `document.querySelector('button')`으로 가져온 DOM 요소랑 같을까?

예약 내역을 조회한 뒤 리렌더링되면서 버튼이 교체됐다고 가정해 보자. 미리 `querySelector()`로 찾아 둔 버튼은 이미 DOM에서 제거된 상태다.

`getByRole()`이 반환하는 건 [Locator](https://playwright.dev/docs/locators). 어떤 요소를 찾을지 조건을 지정해 두고 실제로 사용할 때 조회한다. 그래서 리렌더링 이후에 `button.click()`을 호출하면 새로 렌더링된 버튼을 찾는다.

## 버튼을 찾았으면 바로 클릭하나?

버튼에서 `disabled`를 제거하고 그 위에 로딩 레이어를 띄워 봤다. `await expect(button).toBeEnabled()`는 통과했는데 `await button.click()`은 레이어가 클릭을 가로채서 타임아웃이 났다.

Playwright는 버튼이 활성화됐는지(Enabled), 클릭이 실제 버튼에 전달될 수 있는지(Receives Events)를 따로 확인한다. 이런 검사를 [Actionability Checks](https://playwright.dev/docs/actionability)라고 하고, 필요한 조건을 만족할 때까지 알아서 기다려 주는 게 **Auto-waiting**.

그럼 버튼이 움직이다가 멈춘 건(Stable) 어떻게 알지? [소스](https://github.com/microsoft/playwright/blob/v1.62.1/packages/injected/src/injectedScript.ts#L624-L667)를 보면 `requestAnimationFrame`으로 연속된 프레임에서 `getBoundingClientRect()`를 호출해 위치와 크기가 같은지 비교한다.

## 클릭 직후에 문구를 비교하면?

```ts
const text = await status.textContent()
expect(text).toBe('예약 취소 완료')
```

로컬에서 실행해 보니 ‘처리 중’이라 실패. 이후 화면이 바뀌어도 `text`에는 이미 읽어 온 ‘처리 중’이 들어 있다.

문제에선 `expect(status)`로 Locator를 넘겼다. `toHaveText()`는 문구가 ‘처리 중’이면 해당 요소를 다시 찾아 텍스트를 비교한다. 이걸 [Auto-retrying assertions](https://playwright.dev/docs/test-assertions#auto-retrying-assertions)라고 한다. 이때 `click()`까지 다시 실행하진 않는다.

> `MutationObserver`로 감지하나? [소스](https://github.com/microsoft/playwright/blob/v1.62.1/packages/playwright-core/src/server/frames.ts#L1380-L1440)를 보니 간격을 두고 다시 검사하는 폴링 방식. 미디어 쿼리로 숨긴 `role="status"` 요소가 보이도록 창을 넓혀 보니 DOM 변경은 0건인데 `getByRole('status')`로 찾은 요소는 0개에서 1개로 바뀌었다. DOM 변경만 감지하면 이런 경우를 놓친다.

## 서버에서 409를 내려줬는데 왜 통과했지?

취소 API가 성공했을 때만 ‘예약 취소 완료’를 띄웠다면 테스트는 실패했을 거다. 그럼 아래처럼 순서를 바꾸면?

```ts
// 취소 버튼 클릭 시 실행되는 앱 코드를 단순화한 예시
const request = fetch('/reservations/123', { method: 'DELETE' })
setStatus('예약 취소 완료')

const response = await request
if (!response.ok) setStatus('예약 취소 실패')
```

성공할 거라고 가정하고 서버 응답이 오기 전에 UI에 먼저 반영하는 걸 **낙관적 업데이트(Optimistic Update)**라고 한다.

`await button.click()`과 앱의 `await request`는 서로 다른 Promise를 기다린다. 앱에서 응답을 기다리는 동안 테스트는 다음 줄로 넘어가서 이미 바뀐 문구를 확인할 수 있다.

## 문제 답변

| 코드 | 기다리는 조건 | 보장하지 못하는 것 |
| --- | --- | --- |
| `click()` | 버튼이 하나만 잡히고 화면에 보여야 한다. 위치와 크기가 안정적이고 활성화돼 클릭을 받을 수 있어야 한다. `inert` 영역도 제외. | 취소 요청이 나갔는지, 성공했는지. `onClick`을 빼먹어도 클릭은 된다. |
| `toHaveText()` | 제한 시간 안에 문구가 ‘예약 취소 완료’와 일치하면 바로 통과. | 이후에도 문구가 유지되는지, 실제 예약이 취소됐는지. |

![로컬 모의 서버에서 문구 검증은 573ms에 통과했지만 취소 요청은 1,260ms에 거절됨](./assets/cancel-timing.png)

로컬에선 ‘처리 중’을 거쳐 539ms에 ‘예약 취소 완료’를 띄웠다. 문구 검증까지 통과한 건 573ms, 서버에서 `409`를 내려준 건 1,260ms. 이후 ‘예약 취소 실패’로 바뀌어도 이미 끝난 검증은 다시 실행되지 않는다.

처음에 잡아 놓은 18시 예약을 `GET /reservations/123`으로 다시 조회해 보니 `CONFIRMED` 그대로였다. 실제 취소 여부까지 테스트하려면 같은 예약 번호로 조회했을 때 `CANCELLED`로 바뀌었는지 확인해야 한다.
