---
source: d51c9d526124eda48daa16195087f2b5550044ef
merge: cb631c19d7f4d1742c2ec3c1d4cafd281d07f3c0
categories:
  - quiz
  - testing
  - web
tags:
  - quiz
  - Playwright
  - 테스트 자동화
  - 낙관적 업데이트
review_thread:
  - role: user
    text: Playwright의 page.waitForResponse()를 사용하면 될 것 같다. 클릭 전에 예약 취소 API의 URL과 HTTP Method를 기준으로 응답 대기를 등록하고, 클릭 이후 expect(response.ok()).toBe(true)로 성공 여부를 검증한다. 이렇게 하면 낙관적 업데이트로 완료 문구가 먼저 표시되더라도 409 응답이 왔을 때 테스트가 실패한다. 실제 예약 상태까지 확인하려면 expect.poll()로 해당 예약을 재조회해서 CANCELLED로 변경됐는지 검증할 수 있다.
---

- **확인된 이해** — Playwright의 Locator가 매번 요소를 동적으로 조회하는 방식과 Actionability Checks의 작동 원리, 그리고 낙관적 업데이트 상황에서 Auto-retrying assertions가 서버의 실제 상태와 무관하게 UI의 중간 상태를 통과시킬 수 있음을 코드와 테스트 결과를 통해 정확히 설명했습니다.
- **더 확인할 부분** — 낙관적 업데이트를 사용하는 애플리케이션에서 테스트가 &#39;예약 취소 완료&#39; 상태뿐만 아니라 서버의 최종 상태까지 보장받으려면, API 응답 대기 혹은 네트워크 요청의 성공 여부를 기다리는 검증 방식이 필요합니다.
- **점검 질문** — 낙관적 업데이트가 적용된 UI에서 테스트 도중에 실제로 서버 응답이 409 오류를 반환했을 때, 해당 테스트가 실패하도록 개선하려면 Playwright의 어떤 기능을 사용하는 것이 가장 적절할까요?
