---
title: "공통 모달 아키텍처 설계"
summary: "동시 호출과 화면 이동을 처리하는 비동기 확인 모달의 계약, 상태 모델, 접근성, 테스트 전략을 설계하는 문제."
level: 전문
format: fe-quiz
---

## 2. 시니어 | 공통 모달 아키텍처 설계

여러 서비스에서 `await confirm({ title: '삭제하시겠습니까?' })` 형태의 공통 모달을 사용하려 합니다.

- 모달을 연 상태에서 다른 모달 호출이 들어올 수 있습니다.
- 화면 이동으로 모달이나 호출 버튼이 사라질 수 있습니다.
- 키보드와 스크린리더 사용자도 이용할 수 있어야 합니다.

호출자가 무한 대기하거나 잘못된 결과를 받지 않도록 API 계약과 상태 모델을 어떻게 설계하시겠습니까? 접근성과 테스트 전략, 설계 선택의 장단점도 설명해 주세요.

평가 관점: 비동기 생명주기, 동시 호출 정책, 사용자 경험, 회귀 테스트.

참고: [React 공식 문서](https://react.dev/reference/rules/react-calls-components-and-hooks?utm_source=chatgpt.com) · [토스 접근성 사례](https://toss.tech/article/38743?utm_source=chatgpt.com) · [Amazon FE 채용 공고](https://www.amazon.jobs/en/jobs/10610405/front-end-engineer-demand-tech-experience?gh_src=anitab.org+job+board&utm_source=chatgpt.com)

### 내 답변

#### 원래 쓰던 `onConfirm`과 뭐가 다른가

원래는 삭제 버튼을 누르면 모달을 띄우고, 모달의 `onConfirm`에 삭제 API를 호출하는 함수를 넣었다. 한 화면에서만 쓰면 이게 단순하다. 여러 화면이 같은 확인 모달을 쓴다면 `await confirm()`으로 확인과 삭제를 호출 화면의 한 함수에서 이어서 읽을 수 있게 할 것 같다.

```js
// 기존 방식
openModal({
  title: '삭제하시겠습니까?',
  onConfirm: () => deleteItem(id),
});

// 공통 confirm 방식
async function onDeleteClick(id, trigger, screenSignal) {
  const result = await confirm({
    title: '삭제하시겠습니까?',
    trigger,
    signal: screenSignal,
  });

  if (result.status === 'confirmed' && !screenSignal.aborted) {
    await deleteItem(id);
  }
}
```

모달 버튼에 이벤트를 다는 건 똑같다. 기존에는 확인 버튼이 `onConfirm`을 실행했고, 새 방식에서는 그 버튼이 Promise를 완료해서 호출자에게 선택 결과를 돌려준다. 삭제 API는 그 결과가 확인일 때 호출한다.

처음에 궁금했던 건 `await` 중에 다른 모달 호출이 어떻게 들어오느냐였다. `await`는 호출한 함수의 다음 줄만 기다리게 한다. 모달이 화면에 뜨기 전 빠른 두 번 클릭이나 다른 비동기 작업의 콜백까지 막지는 않는다.

#### 한 번에 하나만 열고, 요청은 한 번만 끝낸다

모달 상태는 **대기 → 열림(ID) → 대기**로 잡겠다. 새 호출을 받으면 화면을 그리기 전에 활성 요청으로 기록한다. 이미 열려 있다면 두 번째 요청은 `modal-already-open`으로 바로 끝낸다. 큐에 넣는 방법도 있지만, 삭제 모달이 나중에 다른 화면에서 올라오면 뭘 삭제하는지 헷갈릴 수 있다. 즉시 종료하는 쪽은 두 번째 요청을 자동으로 이어서 처리해 주지 않으니 호출 화면에서 다시 시도할 수 있게 안내해야 한다.

```js
function cancelled(reason) {
  return { status: 'cancelled', reason };
}

function createConfirmController(render) {
  let active = null;
  let nextId = 0;

  function finish(id, result) {
    if (active?.id !== id) return;

    const { resolve, signal, onAbort } = active;
    active = null;
    signal?.removeEventListener('abort', onAbort);
    render(null);
    resolve(result);
  }

  function confirm({ title, trigger, signal }) {
    if (signal?.aborted) return Promise.resolve(cancelled('caller-screen-closed'));
    if (active) return Promise.resolve(cancelled('modal-already-open'));

    return new Promise(resolve => {
      const id = ++nextId;
      const onAbort = () => finish(id, cancelled('caller-screen-closed'));

      active = { id, resolve, signal, onAbort };
      signal?.addEventListener('abort', onAbort, { once: true });
      render({ id, title, trigger, signal });
    });
  }

  function dispose() {
    if (active) finish(active.id, cancelled('modal-manager-closed'));
  }

  return { confirm, finish, dispose };
}
```

공통 모달을 앱 상단에 두면 호출 화면이 사라져도 모달 관리자는 살아 있다. 그래서 화면마다 `AbortController`를 두고, 그 화면이 끝날 때 `abort()`를 호출한다. 호출 화면이 닫히면 `caller-screen-closed`로 끝내고, 모달 관리자 자체가 사라지면 `dispose()`로 남은 요청을 `modal-manager-closed`로 끝낸다. A를 닫고 B가 열린 뒤 A의 닫힘 이벤트가 뒤늦게 와도, `finish`가 ID를 확인하므로 B는 그대로다.

#### 웹 접근성은 모달 UI에 이렇게 연결한다

네이티브 `<dialog>`를 `showModal()`로 열어서 배경을 조작할 수 없게 한다. `aria-labelledby`에는 화면에 보이는 제목의 ID를 연결한다. 삭제처럼 되돌리기 어려운 작업은 취소 버튼에 먼저 포커스를 두고, Esc와 취소 버튼은 같은 종료 함수로 보내서 `user-cancelled`를 반환한다. [W3C 모달 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [MDN의 showModal 동작](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal)

```jsx
function ConfirmDialog({ request, finish, fallbackRef }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const dismiss = () => finish(request.id, cancelled('user-cancelled'));

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current.focus();

    return () => {
      if (dialog.open) dialog.close();
      if (request.signal?.aborted) return; // 새 화면에서 포커스를 잡는다.

      const trigger = request.trigger;
      if (trigger?.isConnected) trigger.focus();
      if (!trigger?.isConnected || document.activeElement !== trigger) {
        fallbackRef.current?.focus();
      }
    };
  }, [request, fallbackRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        dismiss();
      }}
      onClose={event => {
        if (!event.currentTarget.open) dismiss();
      }}
    >
      <h2 id={titleId}>{request.title}</h2>
      <button type="button" ref={cancelRef} onClick={dismiss}>취소</button>
      <button type="button" onClick={() => finish(request.id, { status: 'confirmed' })}>
        삭제
      </button>
    </dialog>
  );
}
```

모달 관리자는 요청이 있을 때 `key={request.id}`로 이 UI를 렌더링한다. 원래 버튼이 삭제된 행과 같이 사라질 수 있으니, `fallbackRef`는 `tabIndex={-1}`을 준 목록 제목처럼 다음에 읽을 만한 요소에 연결한다. 화면을 이동한 경우에는 라우트 쪽에서 새 화면 제목으로 포커스를 옮긴다.

#### 검증 방법

- 모달을 그리기 전에 `confirm()`을 두 번 호출해 두 번째 호출이 바로 `modal-already-open`으로 끝나는지 확인한다.
- A를 열고 화면을 이동한 뒤 B를 연다. A의 늦은 닫힘 이벤트를 보내도 B가 열려 있는지, A의 Promise가 취소로 끝났는지 본다.
- 확인 버튼을 두 번 눌러도 삭제 API는 한 번만 호출되고, 취소·Esc·화면 이동에서는 호출되지 않는지 확인한다.
- 브라우저에서 취소 버튼에 초기 포커스가 가는지, `Tab`과 `Shift+Tab`으로 배경에 접근할 수 없는지, 닫을 때 원래 버튼이 없는 상황에서도 포커스가 적절한 곳으로 가는지 확인한다. 스크린리더로는 제목과 버튼 이름이 안내되는지 직접 확인한다.
