---
source: 977e5b81472b487367be872a734cb45a93577040
merge: 00ece3f9fdd78912e63bd461cd04b4d8a0d1ba8d
categories:
  - fe-quiz
  - web
  - javascript
  - react
tags:
  - quiz
  - Streaming SSR
  - BFCache
  - SSE
review_thread:
  - role: user
    text: |-
      [더 확인할 부분]
      화면의 스켈레톤을 영역과 같은 크기로 세팅해야함. 

      [점검 질문]
      pagehide 시 setState를 호출해도 DOM에 반영되기 전에 BFCache에 저장될 수 있으니, DOM을 직접 제어하거나 flushSync로 동기적으로 반영한다.
      이후 세션 검증 API에 지연을 주고 뒤로 가기를 진행하여 event.persisted가 true인지 확인한다.
      이때 이전 계정의 정보가 잠시라도 노출되지 않고 스켈레톤이 유지되는지 확인하면 된다.
---

- **확인된 이해** — 작성자는 Next.js의 스트리밍과 Suspense를 활용해 병렬 데이터 요청 중 준비된 영역부터 렌더링하여 성능을 최적화하고, Error Boundary를 통해 영역별 장애 격리를 구현했습니다. 또한 BFCache로 인해 발생할 수 있는 계정 간 데이터 노출 문제를 pagehide와 pageshow 이벤트를 이용해 세션 재검증 후 가시성을 제어하는 방식으로 해결했습니다.
- **더 확인할 부분** — BFCache 환경에서 페이지를 복구할 때, 세션 검증이 완료되기 전까지 화면의 스켈레톤을 어떻게 유지해야 레이아웃 시프트 없이 자연스러운 UX를 제공할 수 있는지 비교하면 좋을 것 같습니다.
- **점검 질문** — 페이지를 떠날 때(pagehide) 즐겨찾기 영역을 가리는 로직이 실행된 후, 동일한 탭에서 다른 페이지로 이동했다가 다시 뒤로 가기를 눌렀을 때 해당 영역이 초기화된 상태로 즉시 보여지는지 확인해 보셨나요?
