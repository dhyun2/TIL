---
title: "keydown, input, compositionend"
summary: "한글 입력 중 키 입력, 입력값 변경, 글자 조합 완료를 구분하고 Enter로 검색할 때 생길 수 있는 문제를 설명한다."
level: 기초
format: fe-quiz
---

## 개념 | `keydown`, `input`, `compositionend`

한글을 입력할 때 이 세 이벤트는 각각 무엇을 알려주나요? `keydown`에서 Enter를 감지하자마자 검색을 실행하면 어떤 문제가 생길 수 있나요?

**평가 포인트** · 키 입력, 입력값 변경, 글자 조합 완료를 구분하는지.

### 내 답변

우선 영어로 `abc`를 입력할 때랑 한글로 `한`을 입력할 때를 비교해 보자.

```text
영어   a → ab → abc
한글   ㅎ → 하 → 한
```

영어는 뒤에 글자가 하나씩 붙는데, 한글은 자음과 모음을 입력할 때마다 기존 글자가 바뀐다. 이때 글자 조합을 처리해 주는 게 **IME(Input Method Editor, 입력기)**다.

근데 화면에 이미 `한`이라고 보이면 글자가 완성된 거 아닌가? 이 상태에서 `ㅏ`를 한 번 더 입력해 보자.

```text
ㅎ → 하 → 한 → 하나
```

`한`의 받침이었던 `ㄴ`이 다음 글자의 초성으로 넘어간다. **입력창의 값은 이미 바뀌었는데 글자는 아직 조합 중일 수 있다.**

| 이벤트 | 뭘 알려주나? |
| --- | --- |
| `keydown` | 어떤 키를 눌렀는지. 방향키를 눌러도 발생한다. |
| `input` | 사용자 입력으로 값이 바뀌었는지. 마우스로 붙여넣어도 값이 바뀌면 발생한다. |
| `compositionstart` | IME가 글자 조합을 시작했다. |
| `compositionupdate` | 조합 중인 문자열이 바뀌었다. |
| `compositionend` | 글자를 확정하거나 조합을 취소해서 조합이 끝났다. |
| `keyup` | 어떤 키에서 손을 뗐는지. |

#### 그럼 `keydown`에서 Enter를 감지하자마자 검색하면 뭐가 문제일까?

```jsx
const handleKeyDown = (e) => {
  if (e.key === 'Enter') {
    search(keyword);
  }
};

<input
  value={keyword}
  onChange={(e) => setKeyword(e.target.value)}
  onKeyDown={handleKeyDown}
/>
```

한글을 입력할 때 Enter는 IME에서 마지막 글자를 확정하는 데도 쓰이고, 검색창에서 검색을 실행하는 데도 쓰인다. 아래처럼 이벤트가 들어오는 경우를 보자.

```text
한글 조합 중 Enter를 누름
  ↓
keydown → search(keyword) 실행
  ↓
compositionend → 글자 조합 종료
```

글자만 확정하려고 했는데 검색까지 실행될 수 있다. 최종 입력값이 아직 `keyword`에 반영되지 않았다면 이전 값으로 검색할 수도 있다. 여기에 폼의 `onSubmit`에서도 검색을 호출하면 Enter 한 번에 API를 두 번 호출할 여지도 있다.

채팅으로 생각하면 더 와닿는다. 마지막 글자를 확정하려고 Enter를 눌렀는데 메시지까지 전송되는 거다.

#### `isComposing`을 확인하면 되는데 왜 `229`까지 체크할까?

사용자가 Enter를 누르면 운영체제와 IME, 브라우저를 거쳐 JS 이벤트 핸들러가 실행된다. 이때 브라우저와 입력 환경에 따라 이벤트가 들어오는 순서가 달라질 수 있다.

```text
keydown → compositionend    조합 중이라 isComposing이 true
compositionend → keydown    조합이 이미 끝나서 isComposing이 false
```

두 번째 경우도 글자를 확정하려고 누른 Enter일 수 있다. 이때 `isComposing`은 이미 `false`여도 `keyCode`가 `229`로 들어오는 환경이 있다. 그래서 두 값을 같이 확인한다.

| 구분 | `isComposing` | `keyCode === 229` |
| --- | --- | --- |
| 확인 대상 | 키 이벤트가 발생한 시점에 조합 중인가? | IME가 처리하는 키라는 신호가 왔나? |
| 사용 목적 | 조합 여부를 판단하는 기본 기준 | 일부 환경에서 놓치는 키 이벤트를 걸러내는 보완책 |
| 표준 여부 | 표준 속성 | `keyCode`는 사용이 권장되지 않는 기존 속성(deprecated) |

React에서 조합 중인 Enter를 검색에서 제외하려면 `nativeEvent`로 브라우저의 키보드 이벤트를 확인하면 된다.

```jsx
const handleKeyDown = (e) => {
  if (e.key !== 'Enter') return;

  const { isComposing, keyCode } = e.nativeEvent;
  if (isComposing || keyCode === 229) return;

  search(e.currentTarget.value);
};
```

그럼 그냥 `229`만 체크하면 되지 않나? 모든 브라우저와 IME에서 `229`를 준다는 보장이 없다. 그래서 `isComposing`을 우선 확인하고 필요한 환경에서 `229`를 방어 코드로 추가한다. [MDN의 keydown과 IME 처리](https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event#keydown_events_with_ime)

#### 근데 이러면 Enter를 두 번 눌러야 하는 거 아닌가?

그럴 수 있다. 위 코드에서 `return`하면 해당 이벤트 처리는 거기서 끝난다. **조합이 끝났다고 방금 건너뛴 검색을 다시 실행해 주지는 않는다.** 검색으로 처리할 `keydown`이 더 들어오지 않으면 Enter를 한 번 더 눌러야 한다.

그렇다고 `compositionend`마다 검색하면 다음 글자를 입력하다가 조합이 끝나거나 조합을 취소해도 검색이 실행될 수 있다. [MDN의 compositionend](https://developer.mozilla.org/en-US/docs/Web/API/Element/compositionend_event)

나라면 일반 검색창에서는 검색 버튼과 Enter 제출을 폼의 `onSubmit` 한 곳에서 처리한다. 다만 IME가 Enter를 조합 확정에만 쓰면 폼 제출도 발생하지 않을 수 있다.

한 번의 Enter로 조합 확정과 검색을 둘 다 해야 한다면, 지원하는 브라우저와 IME에서 `keydown`, `input`, `compositionend`, `submit` 순서와 그때의 입력값을 찍어본다. 조합 중 Enter가 전달되는데 제출이 빠지는 환경에서는 검색 요청을 기억해 뒀다가 최종 값이 확정되면 한 번만 처리하고, 조합 취소나 포커스 이탈 시에는 그 요청을 버린다. 이때도 **실제로 Enter를 한 번 눌렀을 때 최종 검색어로 API가 딱 한 번 호출되는지** 확인해야 한다.
