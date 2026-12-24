---
source: 789a50e0e319199a33661ba77478b121734fd0e9
merge: 4d77243094ecb312709000db70b564596a580c29
categories:
  - quiz
  - web
  - react
  - testing
tags:
  - quiz
  - 가상 스크롤
  - 스크롤 컨테이너
  - 컴포넌트 렌더링
review_thread:
  - role: user
    text: |-
      [더 확인할 부분]

      `getBoundingClientRect()`를 호출할 때마다 무조건 Reflow가 발생하는 건 아님. 다만 DOM이나 스타일 변경으로 레이아웃을 다시 계산해야 하는 상태에서 좌표를 조회하면 Forced Synchronous Layout이 발생할 수 있음. 이렇게 스타일 변경과 좌표 조회를 반복하면 [Layout Thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)으로 이어질 수 있다.

      Throttle을 적용해서 100ms마다 메뉴 위치를 갱신한다면? 스크롤 속도에 따라 메뉴가 버튼을 뒤늦게 따라올 수 있음.

      그래서 `requestAnimationFrame()`으로 다음 프레임에 위치 갱신을 예약하고, 이미 예약된 작업이 있다면 추가로 등록하지 않도록 하겠음. 이때 필요한 좌표를 먼저 읽고 메뉴의 스타일은 마지막에 변경한다.

      다만 [requestAnimationFrame()](https://developer.mozilla.org/en-US/docs/Web/API/Document/scroll_event#scroll_event_throttling)으로 감싸기만 해도 호출 횟수가 줄어드는 건 아님. 같은 프레임에 `scroll`이랑 `resize`가 같이 발생해도 위치 계산은 한 번만 하려는 목적이다.

      [점검 질문]

      무한 스크롤에서 다음 페이지를 불러올 시점을 판단할 때 자주 사용하는 [IntersectionObserver](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)를 활용하면 됨.

      ```js
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
          closeMenu()
        }
      }, {
        root: scrollContainer,
        threshold: 0
      })

      observer.observe(button)
      ```

      예약 목록을 `root`로 지정하고 메뉴를 연 더보기 버튼이 목록의 표시 영역을 완전히 벗어나면 메뉴를 닫는다. 메뉴를 닫을 땐 `observer.disconnect()`로 관찰도 종료함.

      근데 18시 예약의 DOM을 19시 예약에 재사용했는데 해당 버튼이 여전히 화면에 보인다면?

      `IntersectionObserver`는 같은 DOM에 연결된 예약 정보가 바뀌었는지 알 수 없음. 그래서 메뉴를 열 때 저장해 둔 `reservationId`와의 비교는 여전히 필요하다.

      또한 Observer의 콜백은 비동기로 실행됨. 해당 프레임에 바로 닫아야 하거나 `IntersectionObserver`를 지원하지 않는 구형 WebView라면 메뉴 위치를 갱신하면서 이미 읽어 온 버튼 좌표와 스크롤 컨테이너의 표시 영역을 비교해 처리하겠음.
  - role: assistant
    text: 제시해주신 답변과 같이 `IntersectionObserver`를 사용하여 버튼이 뷰포트에서 이탈하는 즉시 메뉴를 닫는 방식은 매우 효율적이며, `requestAnimationFrame`을 통해 Layout Thrashing을 방지하고 성능을 최적화하는 전략도 적절합니다. 제안하신 대로 DOM 재사용 환경에서는 `reservationId`를 통한 식별자 검증이 필수적이며, 구형 WebView에서의 호환성까지 고려한 `getBoundingClientRect` 기반의 대안 마련도 완벽합니다. 한 가지 더 점검하자면, 메뉴가 열린 상태에서 가상 리스트의 항목이 대량으로 정렬되거나 필터링되어 DOM이 완전히 교체되는 상황이 발생할 때, 기존 메뉴의 인스턴스를 안전하게 정리하고 상위 레이어에서 이벤트를 전파하지 않도록 처리하는 구체적인 로직은 어떻게 구성하시겠습니까?
  - role: user
    text: |-
      정렬이나 필터링으로 목록을 교체할 때는 기존 메뉴를 닫고, useLayoutEffect의 Cleanup 함수에서 이벤트 리스너 제거, Observer 해제, 예약된 requestAnimationFrame 취소 등을 처리하겠음.

      기존 버튼의 DOM 제거 여부는 isConnected로 확인하고, DOM이 재사용되는 경우를 고려해 reservationId도 같이 비교한다.

      또한 React Portal은 DOM 위치가 변경돼도 React 트리를 따라 이벤트가 전파되기 때문에 stopPropagation()으로 버블링을 막는다.

      다만 Capture 단계에서 외부 클릭을 감지하고 있다면 stopPropagation()보다 먼저 실행되기 때문에 contains()로 메뉴 내부에서 발생한 이벤트인지 확인해야 함.
---

- **확인된 이해** — 가상 스크롤 환경에서 DOM 재사용 시 발생하는 메뉴 위치 오차와 식별자 불일치 문제를 해결하기 위해 React Portal과 위치 갱신 로직, 예약 고유 ID 검증 방식을 제안했습니다. 또한, 포커스 제어와 Playwright를 이용한 취소 요청 검증 테스트 전략을 구체적으로 설명했습니다.
- **더 확인할 부분** — 스크롤 속도가 매우 빠를 경우 getBoundingClientRect()를 반복 호출하는 것이 메인 스레드 성능에 미치는 영향과, 이를 최적화하기 위한 스로틀링이나 리퀘스트 애니메이션 프레임 사용 가능성을 확인하면 좋습니다.
- **점검 질문** — 스크롤 중 메뉴 위치를 갱신할 때, 버튼이 뷰포트 영역을 벗어나 완전히 사라지는 시점에는 메뉴를 즉시 닫아야 할 텐데, 이 판단을 위해 어떤 브라우저 API를 활용하는 것이 가장 효율적일까요?
