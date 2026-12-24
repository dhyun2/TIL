---
source: a7a033786ef22ef5cccd6f44b81abed712bc9533
merge: 7151e612c0e9391e5b1cb33a43e7e4283c9e81bf
categories:
  - quiz
  - web
  - css
  - react
tags:
  - quiz
  - 쌓임 맥락
  - 스크롤 컨테이너
  - Popover API
review_thread:
  - role: user
    text: |-
      [더 확인할 부분]

      Portal을 사용하면 React 트리는 유지되지만 실제 DOM 위치가 변경되기 때문에 접근성 트리와 키보드 포커스 이동 순서에 영향을 줄 수 있음.

      예를 들어 더보기 버튼을 클릭해서 메뉴를 열었는데 메뉴가 body의 마지막에 렌더링된다면? Tab을 눌렀을 때 메뉴 내부의 버튼으로 바로 이동하지 않을 수 있음. 따라서 메뉴가 열렸을 때 포커스 이동과 닫혔을 때 기존 버튼으로의 포커스 복귀 등을 직접 처리해야 함.

      반면 Popover API에서 popovertarget을 사용하면 브라우저가 aria-expanded 등의 접근성 정보와 키보드 탐색 순서를 관리해 줌.

      다만 Top Layer에 올라간다고 무조건 배경과의 상호작용이 제한되는 건 아님. dialog.showModal()은 나머지 영역을 inert 상태로 만들지만 Popover는 Non-modal이기 때문에 배경과의 상호작용이 가능함.

      [점검 질문]

      isolation: isolate를 사용하면 새로운 Stacking Context를 생성할 수 있음.

      이외에도 opacity가 1 미만인 경우, position이 relative나 absolute이면서 z-index가 auto가 아닌 경우, position이 fixed나 sticky인 경우 등에도 새로운 Stacking Context가 생성됨.

      단순히 하위 요소들의 쌓임 맥락을 독립적으로 관리하려는 목적이라면 위치나 투명도에 영향을 주지 않는 isolation: isolate를 사용하는 게 적절하다고 생각함.
---

- **확인된 이해** — 작성자는 transform이 새로운 쌓임 맥락(Stacking Context)을 생성하여 자식 요소의 z-index가 상위 요소의 z-index와 독립적으로 동작함을 설명했습니다. 또한, overflow: auto가 적용된 컨테이너 내부의 요소가 잘리는 Clipping 현상과, React Portal 및 브라우저 Top Layer(Popover API)의 차이점을 분석했습니다.
- **더 확인할 부분** — Portal을 사용한 메뉴와 Top Layer를 사용한 메뉴가 브라우저의 접근성 트리(Accessibility Tree)나 키보드 포커스 제어 측면에서 어떻게 다르게 동작하는지 확인하면 좋습니다.
- **점검 질문** — transform을 사용하지 않고도 특정 요소가 새로운 쌓임 맥락을 생성하게 하려면 CSS 속성 중 무엇을 활용할 수 있을까요?
