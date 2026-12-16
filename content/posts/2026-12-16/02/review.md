---
source: 981bb3c8b0a75692eec98c3e362aeae2defc3adb
merge: 36c53cc501b208908e544af3c7d8bbc7e91fae30
categories:
  - quiz
  - web
  - javascript
  - react
  - performance
tags:
  - quiz
  - 메인 스레드
  - 성능 측정
  - 비동기
review_thread:
  - role: user
    text: |-
      지연 로딩 적용 전후로 동일한 기기와 네트워크 환경에서 Performance 탭을 통해 초기 로딩부터 첫 옵션 선택까지 녹화함.
      Main 영역에서 50ms를 초과하는 Long Task를 확인하고, Bottom-up과 Call Tree를 통해 기존 FCP~TTI 구간에서 실행되던 라이브러리 초기화 함수가 옵션 선택 이후로 이동했는지 확인하면 됨.
      더불어 Network에서 JS 다운로드 시점을 확인하고 Interactions에서 Input Delay, Processing Duration, Presentation Delay 중 어느 구간이 증가했는지 비교함.
      단, 로딩 스피너가 먼저 렌더링된다면 해당 인터랙션의 지연 시간은 짧게 측정될 수 있으므로 실제 옵션 선택이 가능해지는 시점까지 별도로 측정해야 함.
---

- **확인된 이해** — 작성자는 초기 로딩 성능(TBT)을 개선하기 위해 무거운 라이브러리를 지연 로딩으로 변경한 후, 저사양 기기에서 첫 옵션 선택 반응이 느려지는 회귀 현상을 분석했습니다. JS 다운로드, 실행, React 렌더링, 스타일 계산 등 메인 스레드 작업이 첫 탭 시점에 집중되면서 성능 저하가 발생했음을 진단하고, 이를 Performance Profiling과 사용자 지표 비교를 통해 해결하는 전략을 제시했습니다.
- **더 확인할 부분** — 지연 로딩이 TBT 개선에 기여한 정도와 첫 옵션 선택의 반응 속도 지연(INP 등) 사이에 명확한 상관관계가 있는지, 대조군 실험을 통해 초기 로딩 시의 메인 스레드 유휴 시간과 이후 탭 전환 시의 비용을 정량적으로 비교할 필요가 있습니다.
- **점검 질문** — 지연 로딩 적용 전후로, Lighthouse의 TBT 측정 구간과 실제 사용자의 첫 옵션 선택 반응 속도(INP)를 비교했을 때, 특정 긴 작업(Long Task)이 어느 시점으로 이동했는지 Performance 탭을 통해 어떻게 구분할 수 있나요?
