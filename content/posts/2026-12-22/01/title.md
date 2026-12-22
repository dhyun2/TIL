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

## 정리

A는 같은 출처의 세션 쿠키를 사용함. B는 `Authorization: Bearer` 헤더로만 인증함. 일단 B의 액세스 토큰은 JWT라고 가정해 보자.

각각 브라우저 기본 `EventSource`와 `fetch` 스트리밍 중 뭘 고를까? 그리고 아래 두 경우에 서버와 화면은 각각 뭘 해야 하고 언제 다시 연결해야 할까?

- Case 1. 연결이 열린 채로 인증이 만료된 경우
- Case 2. 잠깐 오프라인이었다가 돌아온 경우

일단 둘 다 HTTP로 받는 거면 그냥 둘 다 fetch 쓰면 되는 거 아닌가? 이걸 알려면 EventSource랑 fetch 스트리밍이 어디까지 해 주는지부터 알아야 함.

즉, 세 가지 개념이 합쳐진 문제임.

- **쿠키와 Bearer 인증** · 인증 정보를 누가, 어떻게 요청에 붙이는가?
- **SSE와 응답 스트리밍** · HTTP 응답을 어떻게 지속적으로 받는가?
- **시세 데이터 복구** · 연결이 끊어진 동안 놓친 데이터를 어떻게 복구하는가?

## 1. AWS의 응답 스트리밍

[AWS 사례](https://aws.amazon.com/blogs/compute/building-responsive-apis-with-amazon-api-gateway-response-streaming/)에서는 Amazon Bedrock을 사용하는 AI 앱을 예로 듦. GPT에 질문한다고 생각하면 됨.

> SSE가 뭔지 설명해 줘.

답변을 생성하는 데 총 30초가 걸린다고 가정해 보자.

### 1.1 Buffered Response

![AI가 답변을 완성한 뒤 API Gateway가 전체 응답을 한 번에 전달하는 과정](./assets/08bb2e6f200b6cbbab3deaeb.png)

사용자 입장에선 30초 동안 로딩 화면만 보고 있어야 함. 근데 서버에서는 이미 2초 만에 첫 문장이 만들어짐. 그럼 만들어진 것부터 보내주면 안 되나?

### 1.2 Response Streaming

![API Gateway가 먼저 생성된 문장부터 클라에 전달하는 과정](./assets/5dc7ee8bfb7bf152e79dfa41.png)

```text
             0초       2초          10초           30초
버퍼링       요청 ─────────────────────────────── 전체 출력
스트리밍     요청 ─── 첫 문장 ──── 다음 문단 ──── 마지막 문장
```

똑같이 30초가 걸려도 전체 답변이 완성되기 전부터 읽을 수 있음.

이때 나오는 개념이 TTFB(Time To First Byte)임. 요청을 보내고 응답의 첫 번째 바이트를 받기까지 걸리는 시간. 첫 문장이 화면에 그려지는 시점과는 차이가 있을 수 있음.

AWS에서는 API Gateway가 백엔드의 전체 응답을 받아서 전달하던 방식에 응답 스트리밍을 추가함. REST API의 응답 전송 방식을 `STREAM`으로 설정하고 백엔드에서도 만들어진 것부터 보내줘야 클라에서도 먼저 받아볼 수 있음.

## 2. 시세 화면

위에서 GPT가 만들어 준 문장을 주가로 바꿔보자. 근데 답변은 다 쓰면 끝인데 주가는 언제 바뀔지 모름.

### 2.1 폴링

FE에서 일정 시간마다 요청하는 방식. 예를 들어 1초마다 현재가를 조회한다고 가정해 보자.

```javascript
setInterval(async () => {
  const response = await fetch('/stocks/005930');
  const data = await response.json();

  updatePrice(data.price);
}, 1000);
```

![클라에서 반복해서 현재가를 요청하고 매번 응답을 받는 폴링](./assets/48d1b532b74767b6f1f0f0f6.png)

위 그림에서 가격은 한 번 바뀌었는데 요청은 다섯 번 함. 그럼 가격이 바뀔 때 서버에서 알려주면 안 되나?

### 2.2 SSE

클라에서 최초 한 번 요청하고 서버에서 응답을 계속 열어둠. 아래는 서버가 이벤트 이름을 따로 지정하지 않은 경우임.

```javascript
const eventSource = new EventSource('/api/stocks/stream');

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);

  console.log('현재 주가', data.price);
};
```

![한 번의 HTTP 요청에 대해 서버가 시세가 바뀔 때마다 데이터를 보내는 SSE](./assets/82c936421815ddc24e6e1990.png)

여기서 중요한 건 **SSE도 HTTP라는 것**. [WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)은 연결 후 양방향으로 메시지를 주고받을 수 있는데 위 SSE 연결에서는 서버에서 클라로만 이벤트가 내려옴.

## 3. SSE란?

SSE는 Server-Sent Events의 약자. 실제 요청과 응답을 보면 아래와 같음.

### 최초 요청

```http
GET /stocks/stream HTTP/1.1
Host: example.com
Accept: text/event-stream
```

### 최초 응답

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
```

여기까지가 응답 헤더고 이후 같은 응답의 본문으로 아래 내용이 계속 들어옴. 이번엔 시세 이벤트에 `price`라는 이름을 붙여보자.

```text
id: 101
event: price
data: {"symbol":"005930","price":70000}

id: 102
event: price
data: {"symbol":"005930","price":70100}

```

`id`는 이벤트 식별자, `event`는 이벤트 종류, `data`는 실제 데이터임. 빈 줄이 나오면 한 이벤트가 끝남. 서버에서 `retry`로 재연결 대기 시간(ms)도 지정할 수 있음.

## 4. EventSource와 fetch 스트리밍이란?

![HTTP 응답 스트리밍으로 전달되는 SSE를 EventSource와 fetch로 읽는 방법](./assets/7c3a9ba08a0eedcda0c26828.png)

| 용어 | 역할 |
|---|---|
| HTTP | 통신 프로토콜 |
| Response Streaming | 응답을 점진적으로 전달하는 방식 |
| SSE | 이벤트를 전달하는 형식과 동작 규약 |
| EventSource | 브라우저가 제공하는 SSE 전용 API |
| fetch | 다양한 HTTP 요청과 응답을 처리하는 범용 API |
| ReadableStream | 데이터를 도착하는 대로 읽을 수 있는 인터페이스 |

둘 다 SSE를 받을 수 있음. 그럼 브라우저에서 굳이 EventSource를 왜 제공할까?

### 4.1 EventSource

브라우저에서 SSE를 편하게 사용할 수 있게 만든 API임.

```javascript
const source = new EventSource('/stocks/stream');

source.addEventListener('price', (event) => {
  const data = JSON.parse(event.data);

  updatePrice(data.price);
});
```

아까는 `onmessage`로 받았는데 여기서는 왜 `price`지?

서버에서 `event`를 생략하면 기본 이벤트 이름이 `message`임. 근데 위처럼 `event: price`로 내려주면 `onmessage`만 등록해 놓고 기다려도 해당 시세는 안 들어옴. `price` 이벤트를 구독해야 함.

![브라우저의 EventSource가 SSE를 파싱하고 이벤트 ID와 재연결을 관리하는 과정](./assets/498680c3c806604a01e46a5c.png)

브라우저가 이벤트를 구분해 주니 FE에서는 `event.data`에 담긴 JSON 문자열만 파싱하면 됨.

근데 [EventSource 표준 인터페이스](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-eventsource-interface)를 보면 URL 외에 생성자 옵션으로 `withCredentials`만 제공함. 그럼 아래처럼 작성하면?

```javascript
new EventSource('/stocks/stream', {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

`headers`는 기본 EventSource에서 지원하지 않는 옵션이라 이렇게 적어도 Bearer 토큰이 안 붙음. 이제 이번 퀴즈에서 왜 인증 방식을 나눠서 물어봤는지 알 수 있음.

### 4.2 fetch 스트리밍

**일반적인 fetch**

```javascript
const response = await fetch('/stocks');

const data = await response.json();
```

`await fetch()`는 서버에서 모든 응답 데이터를 받을 때까지 기다리는 걸까?

그렇지 않음. 응답 상태 코드와 헤더를 받으면 본문이 다 안 들어왔어도 `await fetch()`로 `Response` 객체를 받을 수 있음. 그 이후에 `response.json()`이 본문을 끝까지 읽고 JSON으로 파싱함.

![fetch가 응답 헤더를 받은 시점과 response.json()이 본문을 다 읽은 시점의 차이](./assets/09769de1e215befc3de6da89.png)

근데 시세는 장이 끝날 때까지 계속 내려준다고 했을 때 `await response.json()`을 해버리면? 현재가 하나 보려고 장 끝날 때까지 기다려야 하나? 게다가 응답 본문 전체가 JSON도 아님.

그래서 [response.body](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#streaming_the_response_body)를 직접 읽음. B처럼 헤더에 토큰을 넣어 요청해 보자. 아래에서 `parser`는 SSE 파서를 미리 생성했다고 가정함.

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
const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
if (type !== 'text/event-stream') {
  throw new Error('SSE 응답이 아님');
}

const stream = response.body.pipeThrough(new TextDecoderStream());
for await (const chunk of stream) {
  parser.feed(chunk); // SSE 파서에 받은 만큼 전달
}
```

`response.body`에서 읽은 바이트를 `TextDecoderStream`으로 디코딩하면 문자열이 들어옴. 여기까지 했으면 바로 `JSON.parse`를 해도 되나?

### 4.3 근데 `chunk` 하나가 시세 하나인가?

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

## 5. 그럼 A랑 B는 각각 뭘 쓸까?

### A. 같은 출처의 세션 쿠키

```js
const source = new EventSource('/stocks/stream');
```

위 코드 어디에도 `sessionId`를 넣어준 적이 없음. 근데 개발자 도구에서 요청 헤더를 보면 아래처럼 들어갈 수 있음.

```http
Cookie: sessionId=abc
```

어제 공부했던 내용임. 같은 출처이고 쿠키 전송 조건이 맞으면 브라우저가 알아서 붙여줌. `HttpOnly`여도 마찬가지고 이 경우 `withCredentials: true`를 따로 줄 필요도 없음.

처음에 둘 다 fetch로 받으면 안 되나 했는데 가능함. 근데 A는 브라우저가 파싱이랑 재연결까지 해 주는데 굳이 내가 다 구현할 이유가 있나? 그래서 **A는 기본 EventSource**를 선택하겠음.

### B. Authorization 헤더만 받는 경우

그럼 `withCredentials: true`를 주면 로컬 스토리지에 있는 토큰도 알아서 붙여주나? 안 붙여줌. B는 4.2에서처럼 클라에서 직접 `Authorization` 헤더를 설정해야 해서 **fetch 스트리밍**을 선택하겠음.

처음에 JWT라고 가정했는데 만약 JWT를 쿠키에 담아서 보내고 서버도 그 쿠키로 인증해 준다면? A처럼 EventSource로도 가능함. 결국 여기서 선택 기준은 **토큰이 JWT인지보다 서버가 어디에서 인증 값을 꺼내는지**임.

## 6. Case 1. 연결이 열린 채로 인증이 만료된 경우

```text
09:00   로그인 및 토큰 발급
09:10   시세 요청 → 인증 성공 → 200 OK
09:20   시세 수신 중
09:30   토큰 만료
09:40   시세가 계속 들어올 수도 있나?
```

가능함. 9시 10분에 요청을 한 번 보냈고 이후에는 같은 응답 본문을 계속 받고 있음. 서버가 최초 요청에서만 인증을 확인했다면 9시 30분에 토큰이 만료돼도 스트림이 알아서 닫히진 않음. A도 브라우저에서 쿠키가 사라진다고 기존 응답이 끝나진 않음.

### 그럼 어제 얘기했던 Redis에 토큰을 등록하면?

예를 들어 PC에서 시세를 보고 있는데 모바일에서 전체 기기 로그아웃을 함. 서버에서 PC 토큰의 `jti`도 사용 불가 목록에 등록했다고 가정해 보자.

그럼 PC에서 보고 있던 시세도 바로 끊기나? **다음 요청이 들어올 때만 Redis를 조회한다면 기존 연결에선 조회할 일이 없음.**

실시간 시세는 권한이 유효한 동안만 제공한다고 가정하겠음. A는 서버 세션 만료 시각, B는 [JWT의 exp](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.4)를 기준으로 서버가 전송을 중단하도록 처리함. 만료 전에 로그아웃하거나 권한이 회수되면? 즉시 반영하려면 해당 구독을 들고 있는 시세 서버에도 알려줘야 함. 주기적으로만 확인하면 다음 확인 시점까지 차이가 생길 수 있음.

### 그럼 만료된 시점에 401을 내려주면 되지 않나?

AWS 사례에서도 API Gateway가 응답 상태 코드와 헤더를 먼저 보내고 이후 본문을 전달함. 위에서는 이미 `200 OK`를 내려줬는데 같은 응답 중간에 상태 코드를 다시 `401`로 바꿀 수 없음. 새 요청이 들어왔을 때는 가능함.

인증이 유효한 동안만 시세를 볼 수 있다고 가정하면 아래와 같이 처리하겠음.

```text
서버에서 인증 만료 감지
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
- **B**는 `controller.abort()`로 기존 요청을 중단하고 갱신한 토큰으로 fetch를 다시 호출함. JS 변수에 새 토큰을 할당해도 이미 보낸 요청 헤더가 바뀌진 않음.

### 근데 만료 이벤트가 오기 전에 끊기면?

화면에서는 터널에 들어가서 끊긴 건지 인증이 만료된 건지 어떻게 알지? 일단 연결 오류 하나만 보고 로그인 화면으로 보내진 않겠음.

- **A**는 [EventSource의 연결 처리 규칙](https://html.spec.whatwg.org/multipage/server-sent-events.html#processing-model)을 보면 정상적으로 열렸던 응답이 끝나면 재연결을 시도함. 근데 새 요청의 최종 응답이 401이면 연결 실패로 끝남. `onerror`에서 상태 코드를 직접 볼 수 없으니 `CLOSED`라고 무조건 만료로 판단하지 않고 별도로 세션 상태를 확인함.
- **B**는 새 요청에서 `response.status`를 확인할 수 있음. 401이 와도 fetch 자체가 알아서 catch로 빠지진 않음. 그래서 위 코드에서 상태 코드를 확인한 것임. [만료된 토큰으로 401을 받은 경우](https://www.rfc-editor.org/rfc/rfc6750#section-3.1) 갱신 성공 후 새 토큰으로 다시 요청함. 조회 권한이 없어서 403이 내려온 거라면 토큰만 계속 재발급받아 봐야 소용없음.

갱신 요청 자체가 네트워크 문제로 실패했다면 통신이 복구됐을 때 다시 확인함. 갱신 권한까지 만료된 게 확인되면 그때 재로그인을 유도함.

## 7. Case 2. 잠깐 오프라인이었다가 돌아온 경우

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

여기선 서버가 연결 종료를 감지하면 해당 구독을 정리함. 화면에선 마지막으로 받은 70,100원과 수신 시각을 남기고 시세 지연 표시. 인터넷이 잠깐 끊겼다고 정상인 토큰까지 다시 발급받을 필요는 없음.

### `online` 이벤트가 발생하면 바로 `connect()`를 호출하면 되나?

기존 스트림이 살아 있거나 브라우저에서 이미 재연결 중이라면 연결이 두 개가 될 수 있음. [온라인 상태](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)는 서버에 실제로 접근할 수 있는지까지 보장하지 않으니 재시도를 앞당기는 힌트로 사용함.

시세가 안 바뀌는 건지 통신이 끊긴 건지 어떻게 구분할까? 예를 들어 15초마다 서버에서 `heartbeat` 이벤트를 보내고 여러 번 연속으로 못 받으면 연결 상태를 다시 확인함. [SSE 주석](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#event_stream_format)인 `: ping`은 연결 유지에 쓸 수 있지만 기본 EventSource에서는 JS 이벤트로 전달되지 않음.

### 그럼 언제 다시 연결하지?

- **A**는 `readyState`가 `CONNECTING`이면 연결 중이거나 재시도 대기 중임. 여기서 `onerror`나 `online`이 발생할 때마다 `new EventSource()`를 호출하면 같은 시세를 두 번 받을 수도 있음. `OPEN`이고 수신도 정상이라면 유지함. 응답이 계속 멎어 직접 재연결해야 한다면 기존 객체부터 닫음. `CLOSED`라면 자동 재연결이 없으니 종료 원인을 확인함.
- **B**는 본문을 읽다 오류가 나거나 예상치 못하게 응답이 끝났다면 직접 재요청함. 일시적인 오류가 반복되면 1초, 2초, 4초 식으로 대기 시간을 늘리되 상한을 두고 [무작위 지연을 추가](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)함. 서버가 복구되는 순간 모든 클라가 동시에 붙는 걸 줄이기 위해서임.

둘 다 화면을 나가면서 의도적으로 닫은 경우라면 예약해 둔 재시도까지 취소함. 재연결 요청이 들어오면 서버에서 인증과 시세 조회 권한을 다시 확인함. 터널을 지나는 동안 인증까지 만료됐다면? 그때는 Case 1로 돌아가면 됨.

### 재연결됐으면 시세 지연 표시를 바로 없애도 되나?

A는 마지막 이벤트 ID가 비어 있지 않다면 같은 EventSource가 자동 재연결할 때 [Last-Event-ID](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header)를 보내줌. 단, 브라우저가 기억한 이벤트 ID와 화면에서 정상 반영한 위치가 다를 수도 있음. 직접 닫고 새 객체를 만들면 기존 ID도 이어지지 않음. 이때는 앱에서 보관한 마지막 반영 위치를 서버와 약속한 쿼리 등으로 전달할 수 있음. B는 마지막 반영 위치를 직접 관리하고 재요청 시 헤더 등으로 전달함.

근데 서버에 103번부터 105번까지의 이력이 없으면? 마지막 ID만 보낸다고 누락된 시세가 복구되진 않음.

- 이력이 남아 있으면 누락분을 순서대로 반영하고 중복은 무시함.
- 이력이 없거나 중간 버전이 비었다면 최신 전체 스냅샷을 다시 받음. 조회 중 들어온 이벤트는 모아뒀다가 스냅샷 버전 이후의 변경분부터 순서대로 반영함.

연결이 열려도 화면은 여전히 102번일 수 있음. **서버의 최신 시세까지 따라잡은 걸 확인한 후 시세 지연 표시를 해제함.**

예를 들어 105번이 삼성전자의 현재가 전체라면 105번 가격으로 교체하면 됨. 근데 103번에서 삼성전자가 바뀌고 104번과 105번은 다른 종목의 변경분이라면? 105번을 받았어도 화면에서 삼성전자는 여전히 70,100원임.

그래서 이 예시에서는 서버가 복구 기준을 105번으로 알려줬다면 그 지점까지 누락 없이 반영했는지 확인하겠음. 이때 번호는 서버가 순서대로 부여한다고 가정한 거고 SSE의 `id` 자체는 문자열임. 어떤 순서로 복구할지까지 SSE에서 정해 주진 않음.

## 8. AWS 사례로 다시 돌아가 보면

[API Gateway REST API의 응답 스트리밍](https://docs.aws.amazon.com/apigateway/latest/developerguide/response-transfer-mode.html)은 최대 15분까지 설정 가능함. 유휴 시간 제한도 Regional과 Private은 5분, Edge-optimized는 30초임. 이건 해당 서비스의 제한임.

그러면 네트워크도 정상이고 인증도 유효한데 스트림이 끊길 수 있음. heartbeat로 유휴 상태는 줄일 수 있어도 최대 응답 시간까지 늘어나진 않음. 장시간 시세를 보여줘야 한다면 이 경우도 재연결과 누락분 복구가 필요함.

## 정리하면

| 상황 | 서버 | 화면 | 언제 재연결? |
| --- | --- | --- | --- |
| 연결 중 인증 만료 | 시세 전송 중단, 가능하면 만료 안내 후 구독 종료 | 기존 연결과 재시도 중단, 인증 상태 확인 | 갱신 또는 재로그인 성공 후 |
| 잠깐 오프라인 | 끊어진 구독 정리, 재요청 시 인증 확인 및 누락분 제공 | 시세 지연 표시, 기존 연결과 수신 상태 확인 | 정상 연결은 유지. 끊겼다면 A는 기본 재시도 활용, B는 직접 재시도 |
| 화면 이탈 | 종료된 구독 정리 | 연결 종료 및 재시도 취소 | 다시 화면에 진입할 때 |

결국 **인증이 유효한지, 연결이 살아 있는지, 화면에 최신 시세가 반영됐는지**를 각각 확인해야 함.
