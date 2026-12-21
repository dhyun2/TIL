---
title: "SSE 시세 화면의 인증 만료와 재연결"
summary: "인증 방식에 따라 시세 스트리밍 방법을 고르고, 연결 중 인증 만료와 오프라인 복귀 시 서버와 화면의 역할을 구분하는 문제."
level: 표준
format: quiz
---

## SSE 시세 화면의 인증 만료와 재연결

시세 화면이 SSE를 받아. A는 같은 출처의 세션 쿠키를 쓰고, B는 `Authorization: Bearer` 헤더만 받아. 각각 브라우저 기본 `EventSource`와 `fetch` 스트리밍 중 뭘 고를래? **연결이 열린 채로 인증이 만료된 경우**와 **잠깐 오프라인이었다가 돌아온 경우**를 나눠서, 서버와 화면이 각각 뭘 해야 하고 언제 다시 연결할지 설명해 봐. [EventSource 표준](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-eventsource-interface)

실제 기출은 아니고, [AWS의 응답 스트리밍 사례](https://aws.amazon.com/blogs/compute/building-responsive-apis-with-amazon-api-gateway-response-streaming/?utm_source=chatgpt.com)를 참고해 만든 문제야.

**평가 포인트** · A와 B의 인증 조건에 맞게 연결 방식을 선택한 이유를 설명하고, 인증 만료와 오프라인 복귀 상황별로 서버와 화면의 역할 및 재연결 시점을 구분하는지.

---

# 답변

## EventSource도 어차피 HTTP 아닌가? 그럼 둘 다 fetch 쓰면 안 되나?

둘 다 fetch로 받을 수 있음. 근데 A는 브라우저 기본 `EventSource`를 쓰고 B는 `fetch` 스트리밍을 쓰겠음. 왜 이렇게 나눴는지 응답 스트리밍부터 정리해 보자.

### AWS에서는 응답 스트리밍을 왜 썼을까?

[AWS 사례](https://aws.amazon.com/blogs/compute/building-responsive-apis-with-amazon-api-gateway-response-streaming/)에서는 Amazon Bedrock을 사용하는 AI 앱을 예로 듦.

예를 들어 AI한테 쿠키랑 세션의 차이를 물어봤는데 전체 답변을 생성하는 데 30초가 걸린다고 가정해 보자. 첫 문장은 2초 만에 만들어졌는데 나머지 답변이 완성될 때까지 로딩만 보고 있어야 하나?

```text
                0초        2초           10초             30초
버퍼링          요청 ────────────────────────────────── 전체 답변
스트리밍        요청 ──── 첫 문장 ───── 다음 문장 ───── 마지막 문장
```

API Gateway에서 응답 전송 방식을 `STREAM`으로 설정하고 백엔드에서도 생성된 내용부터 보내주면 클라에서 먼저 온 문장부터 보여줄 수 있음. 전체 답변을 만드는 데 똑같이 30초가 걸려도 읽기 시작하는 시점이 달라짐. AWS에서 얘기하는 TTFB(Time To First Byte)는 요청 후 응답의 첫 바이트를 받기까지 걸리는 시간임.

그럼 AI가 만들어 주는 문장을 시세로 바꿔보자. AI는 답변이 완성되면 끝나는데 시세는 언제 바뀔지 모름. 가격이 바뀔 때마다 서버에서 보내주면 되지 않나?

```text
클라                                    서버
  │ ─── GET /stocks/stream ────────────▶ │
  │ ◀── 200 OK, text/event-stream ───── │
  │ ◀── id 101     70,000원 ─────────── │
  │ ◀── id 102     70,100원 ─────────── │
  │ ◀── id 103     70,300원 ─────────── │
  │              계속 수신               │
```

여기서 HTTP 요청은 몇 번 보냈을까? **한 번임.** 클라에서 주기적으로 가격을 물어보는 폴링과 달리 한 번 요청하고 그 응답 본문을 계속 받는 형태임.

## SSE, EventSource, fetch 스트리밍

SSE(Server-Sent Events)는 서버에서 클라로 이벤트를 보내는 방식임. 응답의 `Content-Type`은 `text/event-stream`이고 본문은 아래와 같이 내려옴.

```text
id: 101
event: price
data: {"symbol":"005930","price":70000}

id: 102
event: price
data: {"symbol":"005930","price":70100}

```

`id`는 이벤트 식별자, `event`는 이벤트 종류, `data`는 실제 데이터임. 빈 줄이 나오면 한 이벤트가 끝남. 서버에서 `retry`로 재연결 대기 시간(ms)도 지정할 수 있음.

### A. 같은 출처의 세션 쿠키

```js
const source = new EventSource('/stocks/stream');

source.addEventListener('price', (event) => {
  const { symbol, price } = JSON.parse(event.data);
  updatePrice(symbol, price);
});
```

위에서 쿠키를 넣어주는 코드를 작성한 적이 없음. 같은 출처에 요청하고 쿠키 전송 조건이 맞으면 브라우저가 `Cookie: sessionId=abc`를 붙여줌. 이 경우 별도로 `withCredentials: true`를 줄 필요도 없음.

서버에서는 세션이 유효한지, 해당 종목의 실시간 시세를 볼 권한이 있는지 확인 후 응답을 열어줌. 이후 브라우저가 SSE 형식을 파싱해서 `price` 이벤트를 전달해 줌. 복구 가능한 연결 오류에 대한 재연결도 기본 제공하니 A는 EventSource를 선택.

### B. Authorization: Bearer 헤더만 받는다면?

여기서는 액세스 토큰이 JWT라고 가정. 근데 JWT인지 불투명 토큰인지에 따라 선택이 달라지나? 둘 다 이 문제에선 `Authorization` 헤더에 담아야 함.

[기본 EventSource 생성자](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-eventsource-interface)는 URL과 `withCredentials` 옵션만 받음. `withCredentials`를 켜도 내가 원하는 Bearer 헤더를 추가할 수는 없음. 그래서 B는 fetch로 요청 헤더를 직접 설정함.

```js
// 연결과 본문을 읽는 부분만 작성
const controller = new AbortController();
const response = await fetch('/stocks/stream', {
  headers: {
    Accept: 'text/event-stream',
    Authorization: `Bearer ${accessToken}`,
  },
  signal: controller.signal,
});

if (response.status === 401) {
  throw new Error('인증 확인 필요');
}
if (response.status !== 200 || !response.body) {
  throw new Error(`시세 연결 실패 ${response.status}`);
}

const stream = response.body.pipeThrough(new TextDecoderStream());
for await (const chunk of stream) {
  parser.feed(chunk); // SSE 파서에 받은 만큼 전달
}
```

평소처럼 `await response.json()`을 쓰면? 본문이 끝날 때까지 기다리게 됨. 시세는 계속 들어오고 응답은 안 끝남. 게다가 본문 전체가 JSON인 것도 아님. 그래서 [response.body를 스트림으로 읽음](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#streaming_the_response_body).

근데 `chunk` 하나가 시세 하나인가?

```text
chunk 1   id: 101\nevent: pri
chunk 2   ce\ndata: {"price":70
chunk 3   000}\n\nid: 102\nevent: price\ndata: {"price":70100}\n\n
```

첫 이벤트는 세 조각에 걸쳐 들어왔고 마지막 조각에 다음 이벤트까지 들어 있음. 따라서 조각마다 `JSON.parse(chunk)`를 하면 안 됨. 디코딩한 문자열을 SSE 파서에 누적해서 완성된 이벤트의 `data`를 꺼낸 다음 JSON으로 파싱함.

| 구분 | 기본 EventSource | fetch 스트리밍 |
| --- | --- | --- |
| 같은 출처의 쿠키 전송 | 가능 | 가능 |
| Authorization 헤더 직접 설정 | 불가능 | 가능 |
| SSE 파싱 | 브라우저 | 클라 코드나 라이브러리 |
| 새 요청의 HTTP 상태 코드 | onerror에서 직접 확인하기 어려움 | response.status |
| 재연결과 마지막 이벤트 ID | 같은 객체의 자동 재연결 시 브라우저가 관리 | 직접 관리 |
| 연결 종료 | source.close() | controller.abort() |

## 연결이 열린 상태에서 인증이 만료되면?

```text
09:00   로그인 및 토큰 발급
09:10   시세 요청 → 인증 성공 → 200 OK
09:20   시세 수신 중
09:30   토큰 만료
09:40   시세가 계속 들어올 수도 있나?
```

가능함. 9시 10분에 요청을 한 번 보냈고 이후에는 같은 응답 본문을 계속 받고 있음. 서버가 최초 요청에서만 인증을 확인했다면 9시 30분에 토큰이 만료돼도 스트림이 알아서 닫히진 않음. A도 브라우저에서 쿠키가 사라진다고 기존 응답이 끝나진 않음.

### 그럼 만료된 시점에 401을 내려주면 되지 않나?

AWS 사례에서도 API Gateway가 응답 상태 코드와 헤더를 먼저 보내고 이후 본문을 전달함. 위에서는 이미 `200 OK`를 내려줬는데 같은 응답 중간에 상태 코드를 다시 `401`로 바꿀 수 없음. 새 요청이 들어왔을 때는 가능함.

인증이 유효한 동안만 시세를 볼 수 있다고 가정하면 아래와 같이 처리하겠음.

```text
서버에서 인증 만료 또는 권한 회수 감지
  → 시세 전송 중단 → 가능하면 만료 사유 전달 → 스트림 종료 및 구독 정리
화면에서 인증 만료 확인
  → 기존 연결과 재시도 중단 → 시세 지연 표시 → 인증 갱신
      ├ 성공 → 새 인증 정보로 한 번만 재연결 → 누락 시세 복구
      └ 갱신 불가 → 로그인 유도
```

서버에서 세션 무효화나 토큰 만료 시점을 확인하고, 연결이 살아 있다면 아래와 같이 알려줄 수 있음. `auth-expired`는 서비스에서 별도로 약속한 이벤트임.

```text
event: auth-expired
data: {"reason":"TOKEN_EXPIRED"}

```

- **A**는 만료 이벤트를 받으면 `source.close()`로 자동 재연결을 중단함. 세션 갱신 또는 재로그인 후 새 EventSource를 생성하면 브라우저가 새 쿠키를 붙여줌.
- **B**는 기존 스트림을 중단하고 갱신한 토큰으로 fetch를 다시 호출함. JS 변수에 새 토큰을 할당해도 이미 보낸 요청 헤더가 바뀌진 않음.

근데 만료 이벤트를 받기 전에 연결이 끊겼다면? 연결 오류만 보고 무조건 로그아웃시키면 안 됨. A는 자동 재연결 중인지 확인하고 최종 종료됐다면 별도 세션 확인 API 등으로 원인을 확인함. B는 새 요청의 `response.status`가 401인지 확인 가능함. 인증 갱신을 해도 조회 권한 자체가 없는 경우라면 재시도를 멈추고 권한 안내를 보여줌.

## 잠깐 오프라인이었다가 돌아왔다면?

일단 인증은 유효하다고 가정해 보자. 지하철에서 터널을 지나가는 동안 102번까지 받았던 시세가 서버에서는 105번까지 변경됨.

```text
화면                서버
 102  ◀───────────  102
      연결 끊김      103
                    104
                    105
      연결 복구
 102  ───────────▶  마지막으로 반영한 위치 전달
      ◀───────────  103, 104, 105 복구
 105  ◀───────────  이후 실시간 시세 수신
```

### online 이벤트가 발생하면 바로 connect()를 호출하면 되나?

기존 스트림이 살아 있거나 브라우저에서 이미 재연결 중이라면 연결이 두 개가 될 수 있음. [온라인 상태](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)는 서버에 실제로 접근할 수 있는지까지 보장하지 않으니 재시도를 앞당기는 힌트로 사용함.

시세가 안 바뀌는 건지 통신이 끊긴 건지 어떻게 구분할까? 예를 들어 15초마다 서버에서 `heartbeat` 이벤트를 보내고 여러 번 연속으로 못 받으면 연결 상태를 다시 확인함. SSE 주석인 `: ping`은 연결 유지에 쓸 수 있지만 기본 EventSource에서는 JS 이벤트로 전달되지 않음.

- **서버**는 끊어진 구독을 정리하고 재연결 요청이 들어오면 인증과 권한을 다시 확인함. 오프라인인 동안 인증까지 만료됐다면 먼저 인증을 갱신해야 함.
- **화면**은 수신이 끊긴 시점부터 마지막 가격과 수신 시각을 보여주고 시세 지연 표시. 기존 스트림이 정상이라면 유지하고 응답이 멎었다면 정리 후 다시 연결함.
- **A**는 `readyState`가 `CONNECTING`이면 이미 연결을 시도 중이므로 중복 생성하지 않음. `OPEN`이면 실제 수신 여부도 확인. `CLOSED`이면 자동 재연결이 없으므로 종료 원인에 따라 직접 재연결할지 판단함.
- **B**는 읽기 오류나 예상치 못한 응답 종료를 감지해서 직접 재연결함. 일시적인 실패가 반복되면 1초, 2초, 4초 식으로 대기 시간을 늘리고 상한과 무작위 지연을 둠. 화면을 이탈하면서 의도적으로 종료한 경우에는 재연결하지 않음.

### 재연결됐으면 시세 지연 표시를 바로 없애도 되나?

A는 서버에서 `id`를 내려줬다면 같은 EventSource가 자동 재연결할 때 [Last-Event-ID](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header)를 보내줌. 단, 브라우저가 기억한 이벤트 ID와 화면에서 정상 반영한 위치가 다를 수도 있음. 직접 닫고 새 객체를 만들면 기존 ID도 이어지지 않음. 이때는 앱에서 보관한 마지막 반영 위치를 서버와 약속한 쿼리 등으로 전달할 수 있음. B는 마지막 반영 위치를 직접 관리하고 재요청 시 헤더 등으로 전달함.

근데 서버에 103~105번 이력이 없으면? 마지막 ID만 보낸다고 누락된 시세가 복구되진 않음.

- 이력이 남아 있으면 누락분을 순서대로 반영하고 중복은 무시함.
- 이력이 없거나 중간 버전이 비었다면 최신 전체 스냅샷을 다시 받음. 조회 중 들어온 이벤트는 모아뒀다가 스냅샷 버전 이후의 변경분부터 순서대로 반영함.

연결이 열려도 화면은 여전히 102번일 수 있음. **서버의 최신 시세까지 따라잡은 걸 확인한 후 시세 지연 표시를 해제함.**

## AWS 사례로 다시 돌아가 보면

위 AWS 글에서 설명한 API Gateway 응답 스트리밍은 최대 15분까지 설정 가능함. 유휴 시간 제한도 Regional과 Private은 5분, Edge-optimized는 30초임. 이건 해당 서비스의 제한임.

그러면 네트워크도 정상이고 인증도 유효한데 스트림이 끊길 수 있음. heartbeat로 유휴 상태는 피하더라도 최대 응답 시간까지 늘어나진 않음. 장시간 시세를 보여줘야 한다면 이 경우도 재연결과 누락분 복구가 필요함.

결국 **인증이 유효한지, 연결이 살아 있는지, 화면에 최신 시세가 반영됐는지**를 각각 확인해야 함.
