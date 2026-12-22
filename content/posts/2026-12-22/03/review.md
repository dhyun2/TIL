---
source: f6fa7ed18c5847953ef6254d7de310efae1b7c4d
merge: 65dd2fae2e22bb289b678f58a9813363a5c9cc8c
categories:
  - quiz
  - web
  - backend
  - infra
tags:
  - quiz
  - SSE
  - WebSocket
  - 브라우저 동작
review_thread: []
---

- **확인된 이해** — HTTPS 환경에서 발생하는 Mixed Content 차단, 프록시 버퍼링으로 인한 응답 지연, 그리고 WebSocket 업그레이드 실패 문제를 각 프로토콜 특성에 맞춰 분석했습니다. 특히 SSE의 Last-Event-ID를 이용한 재연결 메커니즘과 서버 측 구현의 필요성을 정확히 이해하고 있습니다.
- **더 확인할 부분** — 프록시 서버가 요청을 내부망으로 넘길 때 발생하는 헤더 변조나 호스트 이름 불일치가 업스트림 서버 응답에 미치는 영향을 추가로 확인하면 좋을 것 같습니다.
- **점검 질문** — 프록시 설정에서 proxy&#95;buffering을 끄는 것 외에, SSE 통신 시 응답 데이터를 즉시 클라이언트로 전달하기 위해 서버 측에서 적용할 수 있는 조치에는 무엇이 있을까요?
