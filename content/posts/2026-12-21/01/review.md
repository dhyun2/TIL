---
source: 68413294dddf1979bae88b7fccb096d5cee2454b
merge: 3dee346f83fe099c81e8064e760ebd317bdfb662
categories:
  - quiz
  - web
  - backend
tags:
  - quiz
  - 인증
  - 쿠키
  - 토큰
review_thread:
  - role: user
    text: |-
      내용

      [더 확인할 부분]
      **Safari**
      Safari는 ITP(Intelligent Tracking Prevention)라는 추적 방지 기능
      기본적으로 일반적인 서드 파티 쿠키를 차단
      서버가 SameSite=None; Secure를 지정해도 외부 사이트에 삽입된 iframe에서는 기존 로그인 쿠키를 사용할 수 없는 상황이 발생할 수 있음
      [WebKit — Full Third-Party Cookie Blocking and More](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)

      **Chrome**
      Chrome 일반 모드에서는 사용자 설정과 예외 정책 등에 따라 동작이 달라질 수 있고, 시크릿 모드에서는 기본적으로 서드 파티 쿠키가 차단
      [Google — Privacy Sandbox 정책 변경 발표](https://privacysandbox.google.com/blog/privacy-sandbox-next-steps) · [Chrome 공식 쿠키 설정 문서](https://support.google.com/chrome/answer/95647?hl=ko)


      상황 | Safari 기본 설정 | Chrome 서드 파티 허용 | Chrome 서드 파티 차단
      -- | -- | -- | --
      같은 사이트 요청 | O | O | O
      외부 iframe + Strict | X | X | X
      외부 iframe + Lax | X | X | X
      외부 iframe + None, Secure | X | O | X


      [점검 질문]
      레디스를 사용한다면, 토큰 블랙리스트 등록. 아니라면 서버에서 상태를 저장해놔야 특정 JWT를 즉시 무효화 가능.
  - role: assistant
    text: 네, 작성해주신 내용처럼 서버 세션을 사용하지 않는 순수 JWT 환경에서 즉시 로그아웃을 처리하려면, 서버 측에 별도의 상태를 저장하는 장치를 마련해야 합니다. 말씀하신 대로 Redis와 같은 저장소에 해당 토큰의 ID(jti)를 블랙리스트로 등록하거나 만료 시점까지 상태를 관리하는 방식이 일반적입니다. 그렇다면 JWT의 장점인 '서버의 무상태성(Stateless)'과 '즉시 무효화'라는 두 가지 요구사항 사이에서 균형을 잡기 위해, 토큰의 만료 시간(TTL)을 짧게 유지하는 '액세스 토큰 + 리프레시 토큰' 구조를 사용하는 것이 왜 권장되는지 연결 지어 생각해 보셨나요?
  - role: user
    text: |-
      TTL 너무 길면, 리소스는 적게드나 탈취 위험이 있꼬.
      TTL 너무 짧으면. DB조회 주기가 짧아져 장점이 줄어듬.

      액세스토큰 + 리프레쉬 토큰 활용 시 . 로그아웃또한 간단하고 DB조회주기가 길어짐
---

- **확인된 이해** — 작성자는 세션 ID와 액세스 토큰이 인증에 사용되는 원리를 놀이공원 이용권 예시에 비유하여 설명했습니다. 쿠키는 브라우저가 자동 전송하며 HttpOnly로 보호할 수 있는 반면, Bearer 토큰은 클라이언트 코드나 라이브러리가 헤더에 직접 첨부해야 하며 웹 스토리지에 저장 시 XSS 공격에 취약할 수 있음을 관찰했습니다.
- **더 확인할 부분** — 동일 출처 정책과 별개로 SameSite 쿠키 정책이 사파리나 최신 크롬의 서드 파티 쿠키 차단 정책에 따라 어떻게 다르게 동작하는지 확인하면 좋습니다.
- **점검 질문** — 서버 세션을 사용하지 않고 JWT만 사용하는 경우, 사용자가 로그아웃을 요청했을 때 클라이언트의 토큰을 지우는 것 외에 서버 측에서 강제로 토큰을 무효화하려면 어떤 설계를 추가해야 할까요?
