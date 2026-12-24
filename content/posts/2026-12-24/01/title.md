---
title: "z-index를 높여도 메뉴가 가려지는 이유"
summary: "메뉴가 헤더 뒤에 가려지는 현상과 스크롤 경계에서 잘리는 현상을 구분하고 React Portal과 브라우저의 top layer를 비교하는 문제."
level: 표준
format: quiz
---

## z-index를 높여도 메뉴가 가려지는 이유

`transform`이 적용된 카드 안의 메뉴에 `z-index: 99999`를 줬는데, 카드 바깥의 `z-index: 10` 헤더 뒤에 가려져. 또 스크롤 컨테이너 경계에서는 잘려. 두 증상을 각각 어떤 CSS 규칙으로 설명할 수 있을까? React Portal로 `body`에 옮기는 것과 브라우저의 top layer에 올리는 건 각각 무엇이 달라질까?

**평가 포인트** · 메뉴의 겹침 순서와 표시 영역을 결정하는 규칙을 구분하고, 두 방식이 각각 어떤 제약을 해결하는지 설명할 수 있는지.

---

# 답변

우선 첫 번째는 부모 계층 이슈라고 생각했다. 근데 카드에는 `z-index`를 준 적도 없는데 헤더보다 계층이 낮다는 건 어떻게 알지?

## 헤더의 10이랑 메뉴의 99999를 비교하면 되지 않나?

예약 목록에서 더보기 메뉴를 열었는데 헤더랑 겹쳤다고 가정해 보자. DOM 구조와 관련 CSS는 아래와 같다.

```text
body
└── #root
    ├── header
    └── .list
        └── .card
            └── .menu
```

```css
header { position: relative; z-index: 10; }
.list  { height: 200px; overflow: auto; }
.card  { position: relative; transform: translateZ(0); }
.menu  { position: absolute; z-index: 99999; }
```

`translateZ(0)`이면 Z축으로 0만큼 이동한다. 결국 위치는 그대로인데 이게 무슨 상관이지?

[CSS Transforms 명세](https://drafts.csswg.org/css-transforms-1/#transform-rendering)를 보면 `transform`이 `none`이 아닌 경우 새로운 **Stacking Context(쌓임 맥락)**를 생성한다. 겹치는 요소들을 어떤 순서로 그릴지(Paint Order)를 독립적으로 결정하는 단위다.

위 DOM 트리를 Stacking Context 기준으로 다시 그려 보면 아래와 같다.

```text
Root Stacking Context
├── header   10
└── .card     0
    └── .menu 99999
```

여기서 `#root`랑 `.list`는 어디 갔지? DOM상 부모라고 다 Stacking Context를 만드는 건 아니다. 위 CSS에선 `.list`에 `overflow: auto`만 줬다고 해서 별도의 Stacking Context가 생기진 않는다.

카드의 `z-index`는 기본값인 `auto`. 근데 `transform`이 적용돼 상위 Stacking Context에서 카드의 쌓임 수준(Stack Level)은 0이다.

상위에서는 카드와 그 안의 메뉴를 [한 묶음으로 본다](https://www.w3.org/TR/CSS22/visuren.html#z-index). 그래서 헤더의 10과 비교하는 건 카드의 0이고, 메뉴의 99999는 카드 안에서만 의미가 있다.

카드에 `z-index: 11`을 줬더니 헤더에 가려졌던 메뉴 상단이 보였다.

## 카드를 헤더 위로 올렸는데 메뉴 하단은 왜 잘릴까?

위에서 `overflow: auto`를 준 예약 목록이 **Scroll Container**다. 예약 내역의 전체 높이는 1,000px이고 목록에서 한 번에 볼 수 있는 영역([Scrollport](https://drafts.csswg.org/css-overflow-3/#scrolling))은 200px이다.

목록 상단에서 160px 떨어진 지점에 높이 100px짜리 메뉴를 열어 봤다.

```text
  0px  ┬  예약 목록 시작
       │
160px  │  ┌─ 메뉴 시작
       │  │  시간 변경     40px 보임
200px  ┴──┼──────────────  Scrollport 끝
          │  예약 취소     60px 잘림
260px     └─ 메뉴 끝
```

딱 40px만 보인다. 나머지 60px은 다른 요소가 덮고 있지 않아도 목록 경계에서 잘린다. 이게 **Clipping**.

목록의 `overflow`를 `visible`로 바꾸니 100px 다 보였다. 근데 이렇게 하면 예약 목록 자체를 스크롤할 수 없게 된다.

### 그럼 메뉴에 `position: fixed`를 주면 되지 않나?

보통 `fixed`는 Viewport를 기준으로 위치를 잡는다. 근데 위에서 카드에 `transform`을 줬다. 이 경우 `absolute`나 `fixed`로 지정한 메뉴가 위치를 잡을 때 기준으로 삼는 **Containing Block**은 카드의 패딩 박스(Padding Box)다. 실제로 `fixed`로 바꿔 봐도 보이는 건 40px 그대로였다.

## React Portal로 `body`에 옮기면?

모달 띄울 때 자주 쓰는 [createPortal](https://ko.react.dev/reference/react-dom/createPortal).

```jsx
createPortal(<Menu />, document.body)
```

```text
DOM 트리                     React 트리
body                         App
├── #root                    ├── Header
│   ├── header               └── List
│   └── .list                    └── Card
│       └── .card                    └── Menu
└── .menu
```

처음엔 `#root`랑 같은 계층에 있으니 이제 계층을 신경 쓸 필요가 없다고 생각했다.

메뉴가 DOM상에서 카드와 목록 밖으로 빠졌으니 기존 `transform`과 `overflow`의 영향은 받지 않는다. 근데 이 상태에서 메뉴의 `z-index`를 1로 바꿔 보면? 다시 헤더의 10 뒤에 가려진다.

React 트리에선 여전히 `Card`의 자식이다. 부모가 제공한 Context도 그대로 사용할 수 있고, 메뉴를 클릭하면 React 트리를 따라 이벤트가 버블링(Event Bubbling)돼서 `Card`의 `onClick`도 실행될 수 있다.

## 그럼 브라우저의 Top Layer는?

이번엔 Portal을 빼고 카드 안의 메뉴에 `popover` 속성을 준 뒤 `showPopover()`로 열어 봤다. DOM을 보면 여전히 카드 안에 있다. 근데 브라우저가 해당 메뉴를 일반 문서 위의 [Top Layer](https://drafts.csswg.org/css-position-4/#top-layer)에 그려 준다.

위에서 헤더에 가려졌던 `z-index: 1`인 메뉴도 이때는 헤더 위에 보이고 목록 경계에서도 잘리지 않는다. Top Layer에 여러 요소가 올라오면 나중에 추가된 요소가 위에 그려진다.

### 최상위에 뜨면 뒤에 있는 화면은 클릭 못 하나?

[dialog.showModal()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal)로 모달을 열면 `::backdrop`이 생기고 같은 문서의 나머지 영역이 `inert` 상태가 돼서 클릭이나 포커스가 제한된다. 반면 [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)로 연 메뉴는 Non-modal이라 뒤에 있는 화면과도 상호작용할 수 있다.

결국 처음에 얘기한 부모 계층 이슈는 헤더에 가려진 부분까지만 설명할 수 있다. 아래쪽이 잘린 건 스크롤 영역의 Clipping 때문이었다.

Portal은 메뉴를 DOM 어디에 붙일지, Top Layer는 DOM 위치를 유지한 채 브라우저가 메뉴를 어느 계층에 그릴지에 대한 얘기다.
