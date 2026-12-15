---
source: 1a373d38da87e18a81648967f1ed353fc1df0126
merge: 1c017c2b84e555d6a329480317e91e46e2b80fc3
categories:
  - fe-quiz
  - web
  - javascript
tags:
  - quiz
  - 브라우저 동작
  - 이벤트 루프
  - 비동기 처리
review_thread:
  - role: user
    text: |-
      내용

      [더 확인할 부분]

      구분 | Chrome·Firefox 등에서 볼 수 있는 흐름 | 일부 Safari/WebKit 환경
      -- | -- | --
      첫 번째 이벤트 | keydown | compositionend
      두 번째 이벤트 | compositionend | keydown
      keydown 시 isComposing | true | false
      keyCode | 229일 수 있음 | 229일 수 있음
      조합 확정 Enter의 기본 submit | IME가 소비하면 발생하지 않음 | IME가 소비하면 발생하지 않음



      [점검 질문]
      브라우저는 암묵적으로 IME가 Enter를 글자 조합에 사용하면 폼의 암묵적 제출을 억제하기때문에 `onSubmit`를 쓰는것도 좋은 방법임.
      [Google Chrome — IME-safe enter-to-submit](https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-> guidance/guides/forms/ime-safe-enter-submit.md)
      구글 크롬 개발 가이드에서도 단일 입력창의 폼 제출은 별도 IME처리가 필요하지 않다 기재되어있음.

      하지만 한 번의 Enter로 둘 다 하려면 Enter로 조합 확정과 검색을 모두 처리해야한다.
      조합중 Enter가 들어왔을 떄 검색 의도를 useRef에 저장하고, 조합 완료 및 최종 입력값 반영 후 기본 제출이 발생하지 않은 경우 requestSubmit()을 호출하면 된다.

      이떄 검색 API호출은 onSubmit 한 곳에서 관리하고, 중복 제출과 조합 취소에 대한 예외 처리도 필요하다.
  - role: assistant
    text: 작성해주신 내용처럼 IME 입력 시 브라우저별 이벤트 발생 순서가 다를 수 있다는 점과, `useRef`를 활용해 검색 의도를 저장하고 `requestSubmit()`으로 폼 제출을 관리하는 방식은 매우 안정적인 접근입니다. 특히 `onSubmit`을 활용하여 브라우저의 암묵적 제출 로직을 최대한 활용하는 것이 중복 방지에 효과적이라는 점을 잘 짚어주셨습니다. 그렇다면 제안해주신 `useRef`를 활용한 방식에서, 만약 사용자가 조합 중인 글자를 완성하지 않고 입력을 취소하거나 포커스를 이동시켰을 때, 저장된 검색 의도(`ref`)를 어떻게 초기화하거나 처리하는 것이 가장 안전하다고 생각하시나요?
  - role: user
    text: |-
      조합 중 Esc를 누르거나 포커스를 이동하는 경우 onBlur 등의 이벤트를 통해 ref를 초기화한다. 새로운 조합이 시작될 때도 기존 검색 의도를 초기화하여 이전 상태가 남지 않도록 한다.

      다만 compositionend는 조합 완료뿐만 아니라 취소 시에도 발생할 수 있으므로, 해당 이벤트만으로 검색을 실행하면 안 된다. 제출 의도가 불명확한 경우에는 검색을 실행하지 않고 ref를 초기화하는 것이 안전하다고 생각한다.
---

- **확인된 이해** — 사용자가 한글을 입력할 때 발생하는 IME 조합 과정에서 keydown 이벤트와 Enter 키가 어떻게 충돌하는지 설명했습니다. 특히 브라우저별 이벤트 발생 순서의 차이와, 이를 처리하기 위해 isComposing 속성과 keyCode 229를 조합하여 사용하는 방어적 프로그래밍 기법을 제시했습니다.
- **더 확인할 부분** — 동일한 입력 환경에서 브라우저별로 compositionend 이벤트와 form의 onSubmit 이벤트가 발생하는 구체적인 순서와 타이밍에 차이가 있는지 비교해보면 좋을 것 같습니다.
- **점검 질문** — 한글 입력 중에 Enter를 눌러 조합을 확정하면서 동시에 폼 제출(submit)까지 자연스럽게 처리하려면 어떤 이벤트 흐름을 설계하는 것이 가장 안전한가요?
