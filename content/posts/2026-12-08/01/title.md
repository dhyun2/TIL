---
title: "critical-script, 배달의민족 웹뷰 로딩 성능을 30% 개선한 인라인 스크립트 로딩 전략 이야기"
summary: "B마트 가게홈이 React 번들보다 먼저 API를 요청한 이유와, 이 방식이 스트리밍 SSR과 어떻게 다른지 정리했다."
level: 표준 # 기초 / 표준 / 전문
---

[원문 · 우아한형제들 기술블로그](https://techblog.woowahan.com/27864/)

## 문제 분석

가게홈의 로딩 시간을 줄이기 위해 먼저 생각해 볼 방법은 세 가지다.

- API 응답 시간 단축
- 번들 사이즈 최적화
- `<link rel="preconnect">`로 API 서버와 미리 연결

당시 배민 가게홈은 이 세 가지를 이미 최적화한 상태였다. 그런데 가게홈 데이터를 요청하려면 왜 React 번들이 실행될 때까지 기다려야 할까? HTML을 읽는 도중에 인라인 스크립트로 API를 먼저 요청할 수 있지 않을까?

기존에는 번들을 내려받고 실행한 뒤에야 API 요청이 시작됐다. 요청을 HTML로 옮기면 번들을 준비하는 동안 서버도 가게홈 요청을 처리할 수 있다.

## 인라인 스크립트에서 호출해보기

```html
<html>
  <head>
    <script>
      window.__storeHomeResponse = fetch('https://api.example.com/store/home?storeId=123')
    </script>
    <!-- 번들은 window.__storeHomeResponse에 담긴 응답을 꺼내 사용합니다. -->
    <script src="/static/js/main.3f9a1c2e.js" defer></script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```
위 코드에서 `window.__storeHomeResponse`에 넣은 값은 요청이 끝나기 전에도 전달할 수 있는 Promise다. 나중에 실행되는 앱이 같은 요청을 이어받을 수 있다.

### Next.js에서 문자열로 전달한다는 게 무슨 뜻일까?

```tsx
import Script from 'next/script'

const requestStore = `
  window.__storeHomeResponse = fetch('/api/store/home?storeId=123')
`

<Script id="request-store" strategy="beforeInteractive">
  {requestStore}
</Script>
```

여기서 백틱 안의 코드는 TSX 입장에서는 문자열이다. 예를 들어 `fetch`를 `fecth`라고 써도 TypeScript가 이름 오류를 잡아주지 않는다. 배민의 첫 구현은 별도 패키지에서 TypeScript로 요청 코드를 작성한 뒤 Vite로 빌드하고, 페이지에서 `?raw`로 결과물을 문자열로 읽어 전달했다.

이를 위한 요구사항은 다음과 같다.

- API를 호출할 수 있어야 한다. 인증 정보처럼 API 호출에 필요한 공통 정보도 인라인 스크립트에서 가져와야 한다.
- 빌드 결과물의 크기를 최소한으로 유지. 인라인 스크립트가 커지면 HTML도 커지기 때문이다.
- 최종적으로 출력된 HTML에 인라인 스크립트 형태로 포함되어야 한다.

![인라인 스크립트의 빌드와 삽입 과정](./assets/b4ab75d591278907ac32eec6.png)

## 결과
배민 팀이 갤럭시 S22+와 Wi-Fi 환경에서 측정한 LCP는 적용 전 1,340ms에서 적용 후 847ms로 줄었다. 같은 조건에서 가장 큰 콘텐츠가 약 0.5초 일찍 보인 셈이다.

## 첫 구현에서 아쉬운 점

### 낮은 응집도
페이지와 인라인 스크립트는 일대일로 대응하는데 서로 다른 패키지에 있었다. 가게홈 API가 바뀌면 두 곳을 찾아 고쳐야 했다.

### 메인 앱의 코드 사용 불가
독립된 별도 패키지에서 빌드되므로, 메인 앱의 모듈이나 타입을 바로 가져다 쓰기 어려웠다.

### 번거로운 적용
페이지를 추가할 때마다 요청 스크립트와 빌드 엔트리를 각각 등록해야 했다.

## 번들러 플러그인 구현
CSS Modules와 vanilla-extract에서는 페이지가 스타일 파일을 import하면 플러그인이 빌드 과정에서 이를 변환한다. 배민 팀은 같은 아이디어를 인라인 스크립트에 적용했다.

### 설계

페이지 옆에 요청 코드를 두고 import 경로 끝에 `?as-critical-script`를 붙인다. 플러그인은 이 쿼리가 붙은 모듈을 다음 순서로 처리한다.

![번들러 플러그인의 모듈 변환 과정](./assets/8dbe1b8df6649889832802c2.png)

1. 해당 모듈을 엔트리로 삼아 esbuild로 번들하고 압축한다.
2. 압축된 코드의 크기를 검사하고, 8KB를 넘으면 에러를 발생시켜 빌드를 중단한다.
3. 압축된 코드를 Script 컴포넌트로 감싼 React 컴포넌트로 변환하여 내보낸다.

인라인 스크립트에서 API 응답을 읽으면 이미지 로딩을 메인 번들 실행 및 React 렌더링과 동시에 진행할 수 있습니다. 응답에서 이미지 URL을 꺼내 `<link rel="preload">`를 추가하면, 메인 번들이 실행되기 전에 이미지 다운로드가 시작됩니다.

```ts
// StoreHomePage.critical.ts
const response = fetch(url)
window.__prefetch__.cache.set(url, response)

response
  .then((res) => res.clone().json())
  .then((data) => {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'image'
    link.href = data.bannerImageUrl
    document.head.appendChild(link)
  })
```

### 첫 화면의 스켈레톤
인라인 스크립트는 HTML 파싱 중에 실행되므로 추가 네트워크 홉(Hop) 없이 JavaScript를 실행할 수 있습니다. 이를 활용하면 스켈레톤처럼 첫 화면에 보이는 요소를 더 일찍 그릴 수 있고, FCP를 개선할 수 있습니다.

## 이건 CSR용일까? 스트리밍 SSR과 뭐가 다를까?

가게홈에서 상품 목록을 누가 그리는지 따라가 보니 차이가 보였다. 이 사례는 Next.js로 개발했지만 정적 HTML을 배포했고, 상품 목록은 브라우저의 React가 그렸다. 데이터를 미리 요청해도 목록을 보려면 메인 번들이 준비돼야 한다.

같은 화면을 스트리밍 SSR로 만든다면 서버가 상품 데이터를 기다리는 동안 화면 틀을 먼저 보내고, 데이터가 준비되면 상품 목록을 담은 HTML을 이어 보낼 수 있다. 브라우저는 메인 번들 실행 전에도 그 목록을 표시할 수 있다. SSR 페이지라도 찜 여부처럼 브라우저에서 따로 조회하는 데이터에는 요청을 앞당기는 아이디어를 적용할 수 있다. [React 스트리밍 SSR 문서](https://react.dev/reference/react-dom/server/renderToPipeableStream#streaming-more-content-as-it-loads)

## 요청을 병렬로 시작하면 어떤 대가가 있을까?

가령 번들 준비에 800ms, API에 300ms가 걸린다고 해보자. 두 작업을 동시에 시작해도 데이터가 도착한 뒤 약 500ms는 더 기다려야 React가 목록을 그릴 수 있다. 인증 정보나 가게 ID를 늦게 받는 화면이라면 요청을 앞당길 수 있는 시간도 그만큼 짧아진다.

먼저 보낸 요청을 앱이 알아보는 장치도 필요하다. 가게홈에서는 URL을 키로 요청 Promise를 보관하고, 메인 앱의 axios 인터셉터가 같은 URL을 만나면 그 Promise를 꺼내 썼다. 이 연결이 빠지면 컴포넌트가 같은 API를 다시 호출한다.

다음에 웹뷰가 느리면 Network 탭에서 가게 데이터 요청이 **얼마나 오래 걸렸는지**와 **언제 시작됐는지**를 함께 보고 싶다. 번들이 실행될 때까지 요청이 대기하고 있다면, 요청에 필요한 값 중 무엇을 그 전에 알 수 있는지부터 확인해 볼 수 있다.
