---
source: 214591193120050063883d353614da078344f683
categories:
  - performance
  - web
  - javascript
  - react
  - tooling
tags:
  - 인라인 스크립트
  - 로딩 워터폴
  - 스트리밍 SSR
review_thread:
  - role: user
    text: |-
      내용
      둘 다 0ms에 시작한다고 치면, React에서 처음 URL을 읽는 경우엔 API가 300ms에 끝나도 번들이 준비되는 800ms쯤 돼야 이미지를 받기 시작함. 인라인에서 preload하면 응답 오자마자 URL을 알 수 있으니까 300ms쯤부터 받을 수 있음. 결국 이미지 다운로드를 500ms 정도 먼저 시작하는 거고, 실제 LCP가 얼마나 줄지는 이미지가 화면에 그려지는 시점까지 봐야 함
---

- **확인된 이해** — 인라인 스크립트가 시작한 `fetch`의 Promise를 React 앱이 이어받는 과정을 코드로 설명했어요. 번들에 800ms, API에 300ms가 걸리는 예시는 데이터가 먼저 도착해도 CSR에서는 상품 목록을 그리려면 번들을 기다려야 한다는 점을 잘 보여줘요.
- **더 확인할 부분** — 배민 팀이 측정한 LCP가 1,340ms에서 847ms로 줄었다는 수치만으로는 어느 구간에서 시간이 줄었는지 알기 어려워요. 같은 기기와 네트워크에서 메인 번들은 그대로 두고 API 요청 시점만 바꾼 뒤, Performance 타임라인에 API 요청 시작·응답 완료·LCP 시점을 나란히 표시하면 차이를 볼 수 있어요.
- **점검 질문** — 글의 800ms·300ms 예시에서 배너 이미지가 LCP 요소이고 그 URL은 API 응답에 들어 있다면, React가 렌더링할 때 처음 URL을 읽는 경우와 인라인 스크립트가 응답 직후 `preload`하는 경우에 이미지 다운로드는 각각 언제 시작될까요?

[Codex 수동 리뷰](https://github.com/dhyun2/TIL/pull/8#issuecomment-7507081842)
