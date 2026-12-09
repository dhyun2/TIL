---
source: 2dad3e2c930c03a293d185077b5e0deab7c33f34
merge: adf5e198a8fd9e82d0b14c268781823a8ae92ace
categories:
  - web
tags:
  - 탭 동기화
  - localStorage
  - BroadcastChannel
review_thread:
  - role: user
    text: |-
      내용
      쉐어드 워커는 여러 탭이 한 곳에서 관리하는 상태나 연결 함께 쓸때 유용함. 웹 소켓 같은거 단순한 탭 간 트리거는 과대 리소스임
      ```
      BroadcastChannel
      1번 탭 ── 'logout' 전송 ──→ 같은 채널을 듣는 2번 탭이 받음

      SharedWorker
      1번 탭 ── 'logout' 전송 ──→ 워커가 받음
                                 └─ 2번 탭의 포트로 다시 전송 ──→ 2번 탭이 받음
      ```

      와 같은 구조.

      [점검 질문]
      엥? 걍 로컬 저장하고 뜨는곳에선 겟 하면 되잖어
  - role: assistant
    text: 말씀하신 대로 로컬 스토리지를 활용하면 페이지가 새로 열릴 때 값을 즉시 읽을 수 있어 동기화가 간편합니다. 다만, 로그아웃처럼 '일회성 트리거'가 중요하거나 서버 세션 기반이라 별도의 데이터 저장소를 두고 싶지 않을 때는 BroadcastChannel이 더 적합한 선택지가 될 수 있습니다. 혹시 새로고침 시에도 상태를 유지해야 하는 기능과 단순한 이벤트 알림 중 어떤 것을 구현할 때 BroadcastChannel이 더 유리하다고 판단하시나요?
---

- **확인된 이해** — 작성자는 localStorage의 storage 이벤트를 통한 탭 간 데이터 변경 감지와, BroadcastChannel API를 이용한 메시지 기반의 탭 간 통신 원리를 설명했습니다. 특히 값이 변경되지 않으면 storage 이벤트가 발생하지 않는다는 점과, BroadcastChannel은 일시적인 메시지 전달에 적합하다는 점을 코드로 직접 확인했습니다.
- **더 확인할 부분** — localStorage 저장 시 값이 같으면 이벤트가 발생하지 않는 특성이 실무에서 데이터 불일치를 유발할 수 있는 케이스가 무엇인지, BroadcastChannel 대신 사용할 수 있는 SharedWorker와의 기술적 차이점을 비교하면 좋겠습니다.
- **점검 질문** — 페이지를 새로고침하거나 나중에 탭을 새로 열었을 때, BroadcastChannel로 주고받은 마지막 메시지를 유지하여 초기 상태를 동기화하려면 어떤 전략을 취해야 할까요?
