---
title: "CORS 훑어보기"
summary: "다른 사이트의 사진은 어떻게 뜨는지, CORS에서 말하는 오리진은 어디까지인지 살펴봤다."
level: 표준
---

[원문](https://jakearchibald.com/2021/cors/)에 플레이그라운드가 같이 있어서 괜찮았음. 주니어한테 CORS 설명할 때도 예시를 같이 보면 좋겠다. [CORS 플레이그라운드](https://jakearchibald.com/2021/cors/playground/)

## 1. CORS가 생기기 전에도 다른 사이트에 요청은 보냈다

~~~html
<script src="…"></script>
<link rel="stylesheet" href="…" />
<iframe src="…"></iframe>
<video src="…"></video>
<audio src="…"></audio>
~~~

이런 태그는 예전부터 다른 사이트 주소를 넣어도 동작했다. 이미지는 보여 주고 오디오는 재생하는 식. 근데 여기에 로그인 쿠키가 붙으면서 문제가 생겼다.

예를 들어 다른 사이트에 은행 프로필 사진이 걸려 있으면, 사진을 요청하는 건 내 브라우저다. 쿠키 설정에 따라 은행에 내 로그인 쿠키도 같이 간다. 은행이 로그인한 사람한테만 사진을 보여 준다면? 사진을 올린 쪽은 사진이 떴는지만 보고도 내가 은행에 로그인했는지 짐작할 수 있다.

야후 메일 사례는 한 단계 더 갔다. 당시 브라우저는 받은편지함 HTML도 스타일시트로 해석하려고 했다. CSS는 중간에 이상한 문법이 있어도 읽을 수 있는 부분은 계속 읽는다. 그 과정에서 비공개 메일 내용 일부가 외부 요청에 섞여 나갔다.

## 2. 그럼 Content-Type을 같이 안 보낸다는 건가?

여기서 잠깐 헷갈렸다. Content-Type은 서버가 응답에 붙이는 파일 종류 표시다. 일반 모드에서 다른 오리진의 CSS를 가져올 때는 서버가 `Content-Type: text/css`라고 보내야 브라우저가 스타일시트로 쓴다. 야후 예시로 치면 받은편지함은 `text/html`이니까 여기서 걸린다.

이미지나 옛 페이지의 CSS(쿼크 모드)는 표시가 부정확해도 동작하던 경우가 많았다. 여기에 똑같은 규칙을 적용하면 기존 페이지가 깨진다는 얘기였다.

같이 나온 것들도 짧게 메모.

- `X-Content-Type-Options: nosniff`는 스크립트나 CSS의 타입이 맞지 않을 때 브라우저가 사용을 막게 한다.
- CORB는 일부 교차 오리진 `no-cors` 응답이 페이지 쪽에 전달되는 걸 막는 보호 기능이다. 글에서는 HTML, JSON, XML을 예로 들었다.
- 쿠키의 `SameSite` 설정에 따라 다른 사이트에서 시작한 요청에는 쿠키가 빠질 수 있다. 위의 은행 예시라면 은행은 로그아웃 상태의 요청을 받게 된다.

## 3. 같은 사이트면 같은 오리진인가?

`https://help.yourbank.com/foo`를 쪼개 보니 좀 쉬웠다. `https`는 스킴, `yourbank.com`은 등록 도메인이고 `help`는 그 앞에 붙은 서브도메인 이름이다. `/foo`는 경로다.

여기서 `help`만 `profile`로 바꾸면 같은 사이트여도 오리진은 달라진다. 오리진은 스킴, 호스트 전체, 포트를 보기 때문. 동일 오리진 정책은 다른 오리진의 응답 내용을 JS가 읽는 걸 기본적으로 제한하고, CORS로 서버가 허용하면 읽을 수 있다. 쿠키의 SameSite는 이름 그대로 사이트를 기준으로 본다.

그런데 `app.glitch.me`랑 `other-app.glitch.me`는 왜 다른 사이트지? 처음엔 `other-app`의 하이픈 때문인가 했다. 여기서 봐야 할 건 주소 오른쪽이었다. 브라우저가 참고하는 공개 접미사 목록에 `glitch.me` 전체가 들어 있다. 이 예시에서는 `glitch.me`가 `.com` 같은 역할을 해서, 왼쪽 이름까지 붙인 `app.glitch.me`와 `other-app.glitch.me`가 각각 한 사이트가 된다.

## 4. 근데 React 개발할 때는 CORS를 따로 쓴 기억이 없는데?

쇼핑몰에서 상품 목록을 그린다고 치자. `fetch('/api/products')`면 브라우저 입장에선 같은 오리진이다. 근데 화면은 `shop.example.com`이고 API는 `api.example.com`이면? 같은 회사 서비스여도 호스트가 달라서, JS가 상품 JSON을 읽으려면 API 쪽 허락이 필요하다. 이럴 때 쓰는 게 CORS다.

예전에 XML 안에 허용할 곳을 적자는 제안이 있었다는데, 그럼 JSON이나 사진에는 어디에 적지? 그래서 파일 종류에 상관없이 쓸 수 있는 HTTP 응답 헤더에 적는다. 상품 API가 아래처럼 답하면 쇼핑몰 화면에서 응답을 읽을 수 있다.

```http
Access-Control-Allow-Origin: https://shop.example.com
```

교차 오리진 `fetch`는 기본이 CORS라서 프론트에서 매번 옵션을 줄 일이 없었다. 반면 `<img>`로 상품 사진을 보여 주기만 할 땐 이 허락이 필요 없다. 그 사진에서 색상을 뽑으려면 그때는 `crossOrigin`과 서버의 허락이 둘 다 필요하다.

## 5. 같은 API인데 주문 내역이면 뭐가 달라지지?

공개 상품 목록은 어느 화면에서 읽어도 된다면 서버가 `Access-Control-Allow-Origin: *`로 열 수 있다. 내 주문 내역은 로그인 쿠키가 필요하다. 다른 오리진의 API에 쿠키를 보내려면 `fetch`에 `credentials: 'include'`를 주고, 서버도 쇼핑몰 오리진을 정확히 적고 `Access-Control-Allow-Credentials: true`로 응답해야 한다. 이때는 `*`를 쓸 수 없다. 누구의 주문을 보여 줄지는 서버가 로그인 정보를 보고 판단한다.

## 6. 내가 보낸 건 PATCH인데 OPTIONS는 뭐지?

배송지를 수정하려고 다른 오리진에 `PATCH`를 보내면 브라우저가 먼저 `OPTIONS`로 이 오리진에서 이 메서드와 헤더를 써도 되는지 물어본다. 이게 preflight. 허용되면 실제 수정 요청이 나가고, 거절되면 여기서 끝난다.

다음에 CORS 에러가 뜨면 Network 탭부터 볼 것. `OPTIONS`에서 멈췄는지, 실제 요청까지 가고 응답을 못 읽은 건지에 따라 확인할 헤더가 다르다. 서버가 요청 오리진마다 다른 허용 헤더를 돌려준다면, 캐시에도 그 차이를 알려 주는 게 `Vary: Origin`이다. [읽은 글](https://devowen.com/572)

## 7. 그럼 GET은 프리플라이트 없이 바로 가나?

다른 오리진의 상품 목록을 그냥 `fetch(url)`로 조회하면 `OPTIONS` 없이 바로 `GET`이 간다. 근데 같은 URL에 로그인 토큰을 `Authorization` 헤더로 붙이면? 이번엔 브라우저가 그 헤더를 보내도 되는지 먼저 확인한다. 메서드만 보면 구분이 안 됐던 이유다.

쇼핑몰 화면에서 다른 오리진의 API를 처음 호출한다고 치자. 따로 적지 않은 헤더는 브라우저 기본값이다.

| 하려는 일 | 내가 보낸 요청 | Network 탭에서 보이는 순서 (허용 시) |
| --- | --- | --- |
| 상품 목록 조회 | `GET` | `GET` |
| 상품 목록을 토큰으로 인증해서 조회 | `GET` + `Authorization` | `OPTIONS → GET` |
| 상품 이미지의 파일 용량 확인 | `HEAD` | `HEAD` |
| 장바구니에 상품 담기 | `POST` + `FormData` | `POST` |
| 같은 상품을 JSON으로 보내기 | `POST` + `Content-Type: application/json` | `OPTIONS → POST` |
| 배송지 수정 | `PATCH` | `OPTIONS → PATCH` |

왜 폼은 바로 갈까? HTML 폼은 CORS가 생기기 전부터 다른 사이트로 제출할 수 있었다. 브라우저는 그런 요청을 지금도 바로 보낸다. 그래도 React 코드가 응답을 읽으려면 서버의 CORS 허용은 여전히 필요하다. [Fetch 표준의 요청 헤더 기준](https://fetch.spec.whatwg.org/#cors-safelisted-request-header)

### 그럼 배송지를 수정할 때마다 OPTIONS가 나가나?

처음엔 `OPTIONS → PATCH`. 서버가 OPTIONS 응답에 `Access-Control-Max-Age: 600`을 주면 브라우저는 그 허용 결과를 최대 10분간 따로 기억한다. 그동안 같은 화면에서 같은 URL로 배송지만 바꿔 보내면 바로 `PATCH`가 간다. 시간이 지났거나 기존 허용 범위에 없는 요청 헤더를 추가하면 다시 `OPTIONS`부터 보낸다. [MDN 예시](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age) · [Fetch 표준의 프리플라이트 캐시](https://fetch.spec.whatwg.org/#cors-preflight-cache)
