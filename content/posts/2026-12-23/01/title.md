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

## 1. 클릭에 await를 붙였는데 API 응답까지 기다리는 거 아닌가?

```ts
await button.click()
await expect(status).toHaveText('예약 취소 완료')
```

예약 취소 버튼이 보여도 비활성화돼 있거나 로딩창이 클릭을 가로채고 있으면 못 누르잖아. `click()`은 버튼 하나를 찾고, 보이는지, 위치랑 크기가 안정됐는지, 활성화돼 있고 클릭을 받을 수 있는지 확인한 다음 누름.

근데 `onClick`을 빼먹어도 버튼은 누를 수 있음. **테스트에서 기다리는 건 `click()`이고, 취소 요청을 보낸 뒤 `fetch()`를 기다리는 건 앱 코드임.** 첫 줄만으로는 요청이 나갔는지도 모름.

## 2. 그럼 문구가 바뀐 건 어떻게 알지? MutationObserver 쓰나?

`toHaveText()`는 ‘처리 중’이면 제한 시간 안에서 요소를 다시 찾아 문구를 비교함. **버튼을 다시 누르는 게 아니라 문구만 다시 읽는 거임.** 한 번 일치하면 바로 통과함.

문구만 보면 `MutationObserver`로 감지해도 될 것 같은데, [Playwright 소스](https://github.com/microsoft/playwright/blob/v1.62.1/packages/playwright-core/src/server/frames.ts#L1380-L1440)를 보면 간격을 두고 다시 검사함. 왜 굳이 폴링할까?

예를 들어 `getByRole('status')`는 기본적으로 숨겨진 요소를 제외함. 미디어 쿼리로 숨겼던 문구가 화면 너비를 늘렸을 때 나타나면? DOM은 그대로인데 이제야 요소가 잡힘. DOM 변경만 감지하면 이런 경우를 놓칠 수 있음.

## 3. 근데 둘 다 통과했으면 취소된 거 아닌가?

18시 예약을 취소할 때 서버 응답이 오기 전에 화면부터 ‘예약 취소 완료’로 바꿨다고 해 보자. 이게 낙관적 업데이트임.

![로컬 모의 서버에서 문구 검증은 573ms에 통과했지만 취소 요청은 1,260ms에 거절됨](./assets/cancel-timing.png)

로컬에서 서버 응답을 일부러 늦춰 보니 573ms에 문구 검증이 끝남. 근데 1,260ms에 서버가 `409`로 취소를 거절함. 그때 ‘예약 취소 실패’로 바뀌어도 이미 통과한 검증이 다시 실행되진 않음.

그래서 **내 18시 예약이 진짜 취소됐냐?** 이걸 확인하려면 같은 예약 번호로 다시 조회해서 `CONFIRMED`였던 상태가 `CANCELLED`로 바뀌었는지까지 봐야 함.
