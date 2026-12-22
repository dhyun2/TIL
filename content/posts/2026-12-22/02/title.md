---
title: "HTTP와 HTTPS 그리고 SSE와 WebSocket"
summary: "TLS가 보호하는 범위와 인증서 검증 과정을 짚고, SSE와 WebSocket이 연결을 맺고 데이터를 주고받는 방식을 비교하는 문제."
level: 표준
format: quiz
---

## HTTP와 HTTPS 그리고 SSE와 WebSocket

같은 API를 HTTP와 HTTPS로 부르면 메서드나 상태 코드의 의미가 바뀔까? TLS가 보호하는 건 뭐고, 브라우저는 인증서에서 뭘 확인할까?

- 우리가 공부한 SSE에서 `new EventSource('/events')`를 HTTPS 예약 화면에서 실행하면 `http://`로 나갈까, `https://`로 나갈까? 연결된 뒤 이벤트 하나하나가 새 HTTP 응답일까, 아니면 기존 응답의 일부일까? 같은 연결로 브라우저도 서버에 메시지를 보낼 수 있을까?
- `new WebSocket('wss://…')`는 HTTPS랑 뭐가 다를까? HTTP/1.1 기준으로 연결할 때 어떤 요청·응답이 오가고, 연결된 뒤에는 HTTP 응답 대신 뭐가 오갈까?

**평가 포인트** · HTTP의 의미와 TLS의 역할을 구분하고, 브라우저의 인증서 검증 기준과 SSE·WebSocket의 연결 절차, 데이터 전송 단위 및 방향을 설명하는지.

---

# 답변

## HTTP든 HTTPS든 메서드랑 상태 코드는 똑같지 않나?

똑같음. HTTP든 HTTPS든 `GET`은 조회할 때 쓰고 `404 Not Found`의 의미도 그대로임. 다만 서버가 HTTP 요청을 HTTPS로 리다이렉트할 수도 있으니 실제로 받는 응답은 다를 수 있음.

![HTTP/1.1에서 HTTPS는 HTTP와 TCP 사이에 TLS가 들어감](./assets/01-http-https.png)

처음엔 TLS가 ‘내가 보낸 게 제대로 왔는지’ 확인해 주는 거라고 생각했음. 그럼 내가 18시로 예약을 걸었을 때 뭘 확인해 주는 걸까?

- **서버 인증**은 내가 접속한 곳이 진짜 예약 서버가 맞는지 확인하는 거임.
- **기밀성**은 중간에서 내 예약 시간이나 로그인 토큰을 읽지 못하게 암호화하는 거고,
- **무결성**은 누가 전송 중에 18시를 19시로 바꾸려고 데이터를 건드리면 그걸 감지하는 거임.

브라우저는 인증서에 적힌 도메인과 접속한 주소의 호스트 이름이 맞는지, 유효기간이 지나진 않았는지, 신뢰하는 인증 기관까지 서명이 이어지는지 확인함. TLS 핸드셰이크에서 서버가 그 인증서에 맞는 [개인 키를 갖고 있는지도 확인함](https://www.rfc-editor.org/rfc/rfc8446#section-4.4.3).

근데 **그래서 내 18시 예약이 됐냐?** 이건 TLS가 모름. 요청이 잘 도착했어도 그사이에 누가 먼저 예약했을 수 있잖아. 예약 결과는 API 응답이나 예약 내역으로 확인해야 함.

## SSE도 결국 HTTP잖아?

```js
// https://api.example.com/reservations 에서 실행
const source = new EventSource('/events')
```

따로 기준 URL을 바꾸지 않았다면 `https://api.example.com/events`로 나감. `/events`는 현재 화면의 프로토콜과 호스트를 그대로 쓰니까.

![예약 접수, 확정, 취소 이벤트가 하나의 HTTP 응답에 이어서 내려오는 과정](./assets/02-sse.png)

처음엔 ‘연결된 상태로 있으니까 같은 응답이지’라고 생각했는데 일반 HTTP도 연결 하나로 요청이랑 응답을 여러 번 주고받을 수 있음.

[SSE](https://html.spec.whatwg.org/multipage/server-sent-events.html#server-sent-events)는 **처음 받은 `200 OK` 응답이 아직 안 끝난 거임.** 서버가 `text/event-stream` 형식으로 응답 본문에 접수, 확정, 취소 이벤트를 계속 써 주는 거라 이벤트마다 `200`이 오는 게 아님.

그럼 나도 여기다 예약 취소해 달라고 보내면 되나? `EventSource`에는 `send()`가 없음. 취소는 `DELETE /reservations/123`으로 따로 요청하고, 취소됐다는 알림은 열어 둔 SSE로 받을 수 있음.

## WebSocket이면 양쪽에서 보낼 수 있지 않나?

가능함. 근데 ‘응답 대신 소켓이 온다’고 쓴 건 틀렸음. 소켓은 통신할 때 쓰는 끝점이고, WebSocket은 HTTP처럼 애플리케이션 계층에서 데이터를 주고받는 규칙임.

![TLS 연결 후 HTTP 101 응답으로 WebSocket으로 전환하고 양방향으로 프레임을 주고받는 과정](./assets/03-upgrade.png)

`new WebSocket('wss://api.example.com/chat')`도 HTTPS처럼 TLS로 통신을 보호함. HTTP/1.1 기준으로 보면 [연결 과정](https://www.rfc-editor.org/rfc/rfc6455#section-1.3)이 이렇다.

1. 브라우저가 `GET /chat`에 `Connection: Upgrade`와 `Upgrade: websocket`을 담아 보냄. 쉽게 말해 이 연결로 이제부터 WebSocket 쓰자는 거임.
2. 서버가 받아주면 `101 Switching Protocols`로 응답함. 브라우저가 전환 헤더와 `Sec-WebSocket-Accept` 값까지 확인하면 전환 완료.
3. 이후엔 양쪽이 **WebSocket 프레임**을 주고받음. 채팅 한 번 보낼 때마다 `200 OK`가 오는 게 아님. 메시지 하나가 여러 프레임으로 나뉠 수도 있음.

골프 예약으로 생각하면 대기 3번에서 2번으로 바뀌었다고 내가 답장할 일은 없잖아. 이런 알림은 SSE로 받고, 매장이랑 ‘18시는 마감인데 19시는 어떠세요?’ 하면서 계속 대화할 거면 WebSocket으로 주고받으면 됨.
