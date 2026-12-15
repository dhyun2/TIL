---
source: 21d1227c01daf443221c5c6109926bf10bc7ecc4
merge: 98e8c437454054b94d333d2e56e39f476ce2b78a
categories:
  - quiz
  - web
  - javascript
  - react
tags:
  - quiz
  - 검색 시스템 설계
  - 웹 접근성
  - 비동기 처리
review_thread:
  - role: user
    text: |-
      [더 확인할 부분]

      일부 Safari 환경에서는 keydown보다 compositionend가 먼저 발생하여 isComposing이 이미 false인 상태일 수 있다. 이 경우 조합 확정용 Enter를 일반 Enter로 인식하여 추천어 선택이나 검색이 실행될 수 있으므로 keyCode === 229도 함께 확인한다.

      [점검 질문]

      브라우저와 IME에 따라 이벤트 발생 순서가 다르므로 모든 환경에서 완벽하게 구분하기는 어렵다고 생각한다.

      compositionend 이후 일정 시간 동안 Enter를 막는 방법도 있지만, 사용자가 실제로 빠르게 Enter를 다시 누른 경우 정상적인 검색까지 막을 수 있다.

      따라서 isComposing과 keyCode 229를 함께 확인하고, 추천어 선택 시 preventDefault로 기본 제출을 막으며 검색 API는 onSubmit에서만 호출한다. 이후 실제 한글 입력기에서 문제가 재현되는 환경에 따라 추가적인 방어 로직을 적용한다.
---

- **확인된 이해** — 사용자의 입력과 추천 목록의 비동기 업데이트 사이에서 발생할 수 있는 데이터 불일치 문제를 requestId와 activeId 관리를 통해 해결하고 있습니다. 특히 한글 IME 조합 상태와 키보드 이벤트를 결합하여 검색 트리거 조건을 정교하게 제어하며, aria-activedescendant를 활용해 접근성을 보장하는 구조를 구현했습니다.
- **더 확인할 부분** — 브라우저마다 compositionend 이벤트와 keydown 이벤트의 발생 순서나 조합 종료 시점이 다를 수 있는데, 특정 브라우저 환경에서 발생할 수 있는 이벤트 처리 차이가 검색어 제출 로직에 미치는 영향은 무엇인가요?
- **점검 질문** — compositionend 발생 직후에 사용자가 즉시 Enter를 눌렀을 때, 이전 조합의 마지막 키 이벤트가 여전히 처리 중이라면 의도치 않은 검색 실행을 어떻게 완벽하게 차단할 수 있을까요?
