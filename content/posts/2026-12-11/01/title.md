---
title: "React 컴포넌트와 Hooks"
summary: "컴포넌트를 JSX로 렌더링할 때와 함수로 직접 호출할 때 상태의 소유권과 Hooks 호출 순서가 어떻게 달라지는지 설명하는 문제."
level: 기초
format: fe-quiz
---

## 1. 핵심 개념 | React 컴포넌트와 Hooks

`<Counter />`로 컴포넌트를 렌더링하는 것과 `Counter()`로 직접 호출하는 것은 어떤 차이가 있나요? Counter 내부에서 `useState`를 사용한다면, 직접 호출하는 방식에서 어떤 문제가 발생할 수 있는지 설명해 주세요.

평가 관점: 컴포넌트의 정체성, 상태의 소유권, Hooks 호출 순서.

### 내 답변

처음에는 `Counter()`든 `<Counter />`든 함수가 다시 실행되면 지역 변수가 초기화되니까, `useState`가 클로저로 값을 기억해 주는 거라고 생각했다. 지역 변수가 다시 만들어지는 건 맞다. 다만 `useState`의 값은 React가 보관하고, 매 렌더링에서 그때의 값을 다시 꺼내 준다. 두 방식에서 달라지는 건 **React가 그 값을 어느 컴포넌트의 상태로 보관하느냐**다.

#### `<Counter />`로 렌더링할 때

JSX로 `<Counter />`를 쓰면 `Counter`를 렌더링하라는 React 엘리먼트가 만들어진다. React는 이 엘리먼트를 보고 렌더 트리에서 `Counter`를 별도 자식 컴포넌트로 관리한다. 내부적으로는 그 자식에 해당하는 Fiber의 Hook 목록에 `count`가 저장된다. 같은 `Counter`를 화면의 두 위치에 렌더링하면 각각 자기 상태를 갖는다. [React의 상태 보존 규칙](https://react.dev/learn/preserving-and-resetting-state)

#### `Counter()`로 직접 호출할 때

`Parent`가 렌더링되는 중에 `Counter()`를 직접 부르면 JavaScript는 그 자리에서 함수를 실행한다. React가 현재 렌더링 중이라고 기록한 Fiber는 여전히 `Parent`다. 그래서 `Counter`의 `useState(0)`도 부모의 Hook 목록에 들어간다. [React의 컴포넌트 호출 규칙](https://react.dev/reference/rules/react-calls-components-and-hooks#never-call-component-functions-directly)

```jsx
function Counter() {
  const [count] = useState(0);
  return <span>{count}</span>;
}

function Parent({ show }) {
  const [name] = useState('Kim');
  return <div>{name}{show ? Counter() : null}</div>;
}
```

`show`가 `true`일 때 부모의 Hook 호출 순서는 `name → count`다. 다음 렌더링에서 `false`가 되면 `name`만 호출된다. React는 이전 Hook 목록을 호출 순서대로 읽는데, 이번에는 두 번째 호출이 빠졌으므로 오류가 날 수 있다.

`show ? <Counter /> : null`로 바꾸면 부모는 매번 `name` Hook만 호출한다. `show`가 `false`가 되면 React가 자식 `Counter`를 제거하고, 다시 `true`가 되면 새로 마운트해서 `count`는 `0`부터 시작한다. 조건에 따라 자식이 보였다 사라져도 부모의 Hook 순서는 그대로다.
