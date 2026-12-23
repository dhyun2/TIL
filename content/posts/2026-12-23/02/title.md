---
title: "예약 취소 E2E에서 회귀를 잡는 방법"
summary: "취소 API 호출을 지워도 통과하던 테스트를 보완하고, 호출 누락과 서버 거절, 새로고침 후 상태 불일치를 구분하는 문제."
level: 전문
format: quiz
---

## 예약 취소 E2E에서 회귀를 잡는 방법

**시니어** 예약 취소 화면은 버튼을 누르면 즉시 ‘취소 완료’를 보여줘. 어느 날 API 호출 코드가 빠졌는데도 기존 E2E는 통과했어. **호출 누락, 서버 거절, 새로고침 후에도 취소가 유지되는지**를 구분해서 잡으려면 어떤 테스트를 둘래? 매 PR에서 돌릴 것과 실제 테스트 서버에서 확인할 것을 나누고, 테스트가 정말 회귀를 잡는지 어떻게 증명할지도 설명해 봐.

**평가 포인트** · 요청이 나갔는지, 서버가 어떻게 응답했는지, 다시 조회한 예약과 화면이 일치하는지를 구분하고 각 테스트가 어떤 결함을 잡는지 보여 줄 수 있는지.

---

# 답변

이전 문제에선 예약 취소 API가 `409`를 내려줬는데도 테스트가 통과했다. 이번엔 아예 API 호출 부분을 지워 봤다.

```ts
setStatus('취소 완료')
// await cancelReservation(id)
```

```ts
await button.click()
await expect(status).toHaveText('취소 완료')
```

그래도 통과. 낙관적 업데이트로 문구부터 바꿔 놨으니 `cancelReservation(id)`를 호출하든 말든 ‘취소 완료’는 뜬다. 이렇게 결함이 있는데도 테스트가 놓친 경우가 False Negative.

## 그럼 waitForResponse()를 쓰면 되지 않나?

[waitForResponse()](https://playwright.dev/docs/api/class-page#page-wait-for-response)로 `DELETE /reservations/123`의 응답을 기다리면 호출을 빼먹었을 때 테스트가 실패한다. 근데 요청은 나갔는데 응답이 안 와도 똑같이 타임아웃이 난다. 어디서 끊겼는지 어떻게 구분하지?

```ts
const sent = page.waitForRequest(req =>
  req.method() === 'DELETE' &&
  new URL(req.url()).pathname === `/reservations/${id}`
)

await button.click()

const request = await sent
const response = await request.response()
expect(response?.status()).toBe(200)
```

클릭 전에 [waitForRequest()](https://playwright.dev/docs/api/class-page#page-wait-for-request)를 등록하고 해당 요청의 [response()](https://playwright.dev/docs/api/class-request#request-response)를 기다린다. 호출이 빠지면 `await sent`에서 멈춘다. 요청이 나갔다면 그다음에 응답이 왔는지, 상태 코드가 `200`인지 확인할 수 있다.

## 근데 409가 오면 무조건 테스트가 실패해야 하나?

취소가 성공해야 하는 케이스에선 실패. 반대로 취소가 거절됐을 때 화면이 원래대로 돌아오는지 보려면 일부러 `409`를 내려줘야 한다.

그럼 `409`를 내려주고 ‘예약 확정’인지 확인하면 되나? 클릭 전에도 ‘예약 확정’이었다. 애초에 화면이 한 번도 안 바뀌어도 통과할 수 있다.

그래서 로컬에선 응답을 보류해 두고 ‘취소 완료’가 뜬 걸 확인한 뒤에 `409`를 내려줬다. 그래야 변경된 상태를 되돌리는 과정(Rollback)까지 확인할 수 있다.

## 문제 답변

### 매 PR에서 확인할 것

[page.route()](https://playwright.dev/docs/mock)로 취소 요청을 가로채서 매번 같은 조건으로 성공과 거절을 재현한다. 두 경우 모두 클릭 한 번에 해당 예약 번호로 `DELETE` 요청이 딱 한 번 나가는지 확인.

| 응답 전 | 응답 | 응답 후 |
| --- | --- | --- |
| 취소 완료 | 200 | 취소 완료 유지 |
| 취소 완료 | 409 | 예약 확정으로 복구, 취소 실패 안내 |

### 실제 테스트 서버에서 확인할 것

위에서 `200`을 내려준 건 내가 작성한 Mock이다. 실제 서버에 취소가 반영됐는지는 알 수 없다.

테스트 서버에 배포한 뒤엔 매번 취소 가능한 예약을 하나 만들고 `CONFIRMED`인지 확인한다. 이번엔 Mock 없이 화면에서 취소하고 성공 응답을 받은 뒤 두 가지를 따로 확인하겠다.

1. 같은 예약 번호로 `GET /reservations/{id}`를 호출했을 때 `CANCELLED`로 바뀌었나? 비동기로 반영된다면 [expect.poll()](https://playwright.dev/docs/test-assertions#expect-poll)로 정해진 시간 안에 재조회한다.
2. `page.reload()` 후 상세 API가 내려준 값도 `CANCELLED`고 화면에도 ‘취소 완료’가 뜨나?

### 테스트가 회귀를 잡는지는 어떻게 확인하지?

해당 코드가 실행됐는지는 Code Coverage로 확인할 수 있다. 근데 그 코드를 지웠을 때 테스트가 실패할까? 코드 일부를 의도적으로 바꿔서 테스트가 잡아내는지 확인하는 게 [Mutation Testing](https://stryker-mutator.io/docs/).

로컬 HTTP 서버와 Chromium에서 정상 동작을 먼저 확인한 뒤, 테스트 코드는 그대로 두고 앱 코드나 서버 동작을 하나씩 바꿔 봤다.

| 바꾼 부분 | 기존 문구 검증 | 추가한 검증이 실패한 지점 |
| --- | --- | --- |
| 취소 API 호출 삭제 | 통과 | `DELETE` 요청 대기 |
| 성공해야 할 요청에 409 응답 | 통과 | 응답 상태 코드 비교 |
| 409 이후 Rollback 삭제 | 통과 | ‘예약 확정’을 기대했는데 ‘취소 완료’ 유지 |
| 서버에서 저장만 빼고 200 응답 | 통과 | 예약 재조회 시 `CONFIRMED` |
| 새로고침 시 무조건 ‘예약 확정’으로 표시 | 통과 | 조회 결과는 `CANCELLED`인데 화면 문구 불일치 |

원복하면 다시 통과. 마지막 두 경우는 화면만 보면 똑같이 ‘예약 확정’으로 보일 수 있다. 근데 조회 결과가 `CONFIRMED`면 서버에서 어떻게 저장하고 조회했는지부터, `CANCELLED`면 프론트에서 그 값을 어떻게 화면에 반영했는지부터 볼 것 같다.
