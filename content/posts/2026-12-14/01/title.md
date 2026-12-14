---
title: "Next.js App Router 첫 화면"
summary: "App Router 첫 접속에서 HTML, RSC Payload, 클라이언트 JS의 역할과 링크 이동의 차이를 설명하는 문제."
level: 기초
format: fe-quiz
---

## 1. 개념 | Next.js App Router 첫 화면

서버가 보내는 HTML, RSC Payload, 클라이언트 JS는 각각 무슨 역할을 하나요? `'use client'` 컴포넌트도 첫 응답 HTML에 들어갈 수 있는지, `<Link>`로 이동할 때는 첫 접속과 뭐가 다른지 설명해 주세요.

### 내 답변

#### 첫 접속 때 좋아요 버튼은 언제 보일까?

상품명은 Server Component에서 그려주고, 좋아요 버튼은 아래처럼 Client Component로 만들었다고 해보자.

```jsx
'use client';

import { useState } from 'react';

export default function LikeButton({ initialCount }) {
  const [count, setCount] = useState(initialCount);

  return (
    <button onClick={() => setCount(prev => prev + 1)}>
      좋아요 {count}
    </button>
  );
}
```

서버에서 조회한 좋아요 수가 3이면 **첫 응답 HTML에 이미 `<button>좋아요 3</button>`이 들어갈 수 있다.** `'use client'`는 여기서부터 브라우저에 보낼 JS에 포함하겠다는 경계를 정한다. Next.js는 첫 화면의 HTML을 만들 때 이 컴포넌트도 서버에서 미리 렌더링한다.

그럼 HTML에 좋아요 수도 들어가 있는데 RSC Payload는 왜 따로 필요할까?

- **HTML**은 브라우저가 파싱해서 DOM을 만들고 첫 화면을 보여주는 데 쓴다. JS가 실행되기 전에도 상품명과 좋아요 버튼을 볼 수 있다.
- **RSC Payload**에는 Server Component가 렌더링한 결과와 그 안에서 `LikeButton`이 들어갈 위치, 어떤 JS 모듈을 불러올지에 대한 참조, `initialCount={3}` 같은 props가 담긴다. React는 이 정보로 서버와 클라이언트에서 렌더링한 부분을 하나의 트리로 맞춘다.
- **클라이언트 JS**가 실행되면 React는 기존 버튼 DOM을 재사용하면서 상태와 클릭 이벤트를 연결한다. 이게 Hydration이다. 이후 버튼을 누르면 `setCount`로 상태가 바뀌고, React가 다시 렌더링해서 좋아요 수를 4로 바꾼다.

[Next.js의 첫 화면 렌더링 과정](https://nextjs.org/docs/app/getting-started/server-and-client-components) · [React의 hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

#### 근데 서버에서도 함수가 실행되면 `useEffect`도 실행되는 거 아닌가?

위 예시에서 `useEffect`도 import하고, `LikeButton`의 `return` 앞에 아래 코드를 넣었다고 해보자.

```jsx
useEffect(() => {
  console.log('좋아요 버튼 마운트');
}, []);
```

`console.log`는 서버에서도 쓸 수 있다. 근데 서버에서 HTML을 만들 때는 이 로그가 안 찍힌다. **컴포넌트 함수 안에서 `useEffect`를 호출하는 시점과 React가 그 안의 콜백을 실행하는 시점이 다르기 때문이다.**

서버에서는 `initialCount`가 3이라는 것만 알면 버튼의 HTML을 만들 수 있다. 브라우저의 DOM에 반영하는 단계(Commit)는 거치지 않는다. 브라우저에서 React가 버튼을 Hydration하고 커밋한 뒤에야 이 콜백이 실행된다.

좋아요를 눌러서 3을 4로 바꾸려면 React가 상태를 기억하고 버튼 함수를 다시 실행할 수 있어야 한다. Server Component는 렌더링 결과만 넘어오고 그 함수 자체는 브라우저에 오지 않는다. 그래서 이 예시에서는 클릭을 처리하고 상태를 관리할 버튼만 Client Component로 분리했다. [React의 useEffect 실행 시점](https://react.dev/reference/react/useEffect)

#### `<Link>`로 다른 상품에 들어가면?

| 구분 | 주소창으로 1번 상품에 첫 접속 | `<Link>`로 2번 상품에 이동 |
| --- | --- | --- |
| HTML | 새 문서를 받아 첫 화면을 그린다 | 기존 문서를 유지한다 |
| RSC Payload | 첫 응답에 포함된 1번 상품의 렌더링 결과를 사용한다 | 2번 상품의 렌더링 결과를 캐시에서 찾고, 부족한 부분만 요청한다 |
| 클라이언트 JS | 기존 버튼 DOM에 클릭 동작을 연결한다 | 이미 받은 JS를 재사용하고 필요한 코드만 추가로 받는다 |
| 공통 레이아웃 | 상단 메뉴와 상품 영역을 함께 그린다 | 상단 메뉴는 그대로 두고 상품 영역을 업데이트한다 |

1번 상품을 보고 있을 때 2번 상품 링크가 화면에 보이면 Next.js가 2번 상품 페이지에 필요한 데이터를 미리 받아둘 수 있다. 이게 Prefetch다. 라우트에 따라 일부만 미리 받거나 생략할 수도 있다.

그럼 `prefetch={false}`면 새로고침이 될까? 이 경우에도 클라이언트에서 이동한다. 쓸 수 있는 캐시가 없으면 클릭한 시점에 필요한 데이터를 요청하면 된다. [Next.js의 링크 이동과 Prefetch](https://nextjs.org/docs/app/getting-started/linking-and-navigating)
