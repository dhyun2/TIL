---
title: "쿠키와 Bearer 헤더의 인증 방식 비교"
summary: "세션 ID와 Bearer 토큰을 요청에 담는 과정과 서버가 각각 확인하는 내용을 비교하는 문제."
level: 표준
format: quiz
---

## 쿠키와 Bearer 헤더의 인증 방식 비교

`Cookie: sessionId=abc`와 `Authorization: Bearer xyz`를 비교해 봐. 각 요청에서 인증에 쓰이는 값은 뭐고, 어디에 실리며, 누가 그 값을 요청에 붙이고, 서버는 뭘 확인할까? `xyz`를 쿠키에 담는다면 이 중 무엇이 바뀔까?

[Bearer 헤더 표준](https://www.rfc-editor.org/rfc/rfc6750#section-2.1)

**평가 포인트** · 인증 값, 전달 위치, 요청에 값을 붙이는 주체, 서버의 검증 방식을 구분하고 `xyz`를 쿠키로 보낼 때 무엇이 달라지는지 설명하는지.

---

# 답변

## 로그인을 했는데 서버는 내가 누군지 어떻게 알지?

예를 들어 골프존에서 로그인을 하고 내 예약 내역을 조회한다고 가정해 보자.

```js
fetch('/reservations');
```

근데 여기 어디에도 내 회원 번호를 넘겨주는 부분이 없음. 그럼 1004번 회원이 요청했을 때랑 1005번 회원이 요청했을 때 서버는 뭘 보고 구분할까?

![로그인 이후 아무런 인증 값 없이 예약 목록을 조회하고 취소하면 서버는 누가 요청했는지 알 수 없다](./assets/0f06bc06a6f6089f9b5e1366.png)

HTTP는 무상태(Stateless)임. 방금 로그인 요청에 성공했다고 해서 다음 요청에 내가 누구인지에 대한 정보가 알아서 따라가진 않음.

그렇다고 예약 목록 조회할 때, 상세 들어갈 때, 취소할 때마다 아이디랑 비밀번호를 넘겨줘야 하나?

로그인 시 서버에서 발급해 준 값을 이후 요청에 같이 넘겨주면 됨. 문제에서 이 값이 각각 `abc`, `xyz`임.

## 1. Cookie: sessionId=abc

### 세션 ID가 뭔데?

놀이공원에서 번호표를 받았다고 가정해 보자. 내 번호표에는 `abc`만 적혀 있음.

![직원이 번호표 abc로 이용자 명부에서 이용권 종류와 만료 시간을 조회하는 과정](./assets/60d9cf1aab28634a824e65e8.png)

내가 자유이용권을 끊었는지, 몇 시까지 이용 가능한지는 직원이 명부에서 `abc`를 찾아봐야 알 수 있음.

여기서 번호표가 세션 ID, 명부가 서버의 세션 저장소임. 위 예시로 돌아가면 서버에 아래와 같이 저장되어 있다고 보면 됨.

```js
// 세션 저장소 예시
{
  abc: { userId: 1004 },
  def: { userId: 1005 },
}
```

그럼 서버에서 발급한 `abc`를 클라에 어떻게 전달하고, 클라는 이걸 어떻게 다시 서버로 넘겨줄까?

### Set-Cookie랑 Cookie

![로그인 후 서버가 세션을 저장하고 브라우저가 쿠키를 받아 다음 예약 조회 요청에 첨부하는 과정](./assets/a88df2575d82d5dfa48b543a.png)

로그인에 성공하면 서버에서 **응답 헤더**에 아래와 같이 내려줌.

```http
Set-Cookie: sessionId=abc; Path=/; HttpOnly; Secure; SameSite=Lax
```

브라우저에서 해당 쿠키를 저장. 이후 같은 출처에서 위에 작성한 `fetch('/reservations')`를 호출하면 실제 **요청 헤더**에는 아래와 같이 들어감.

```http
GET /reservations HTTP/1.1
Host: example.com
Cookie: sessionId=abc
```

`sessionId`는 쿠키 이름이고 실제 세션 ID는 `abc`. 서버에서는 `abc`로 세션을 조회해서 만료되진 않았는지, 누구의 세션인지 확인 후 1004번 회원의 예약 목록을 내려줌.

그럼 로그아웃하면서 서버에서 해당 세션을 삭제했다면? 브라우저에 `abc`가 남아 있어도 서버에서 조회되는 세션이 없으니 해당 값으로는 인증이 안 됨.

### 잠깐. 서버 세션이라고 했으니 세션 스토리지에 들어가나?

![크롬 개발자 도구에서 세션 스토리지의 localhost가 선택되어 있고 하단에 쿠키가 따로 있는 화면](./assets/devtools-storage.png)

위 캡처를 보면 세션 스토리지 아래에 `localhost`가 선택되어 있음. 그럼 여기에 `sessionId`가 들어가나?

**저기서 맨 아래 쿠키를 펼쳐서 해당 사이트를 확인하면 됨.** 위처럼 서버가 `Set-Cookie`로 내려주고 브라우저가 받아들였다면 이름(Name)이 `sessionId`, 값(Value)이 `abc`인 쿠키가 생김. 캡처에는 목록만 나와 있으니 실제로 저장됐는지는 쿠키를 펼쳐봐야 알 수 있음.

![서버 세션 저장소에는 abc에 해당하는 회원 정보가, 브라우저 쿠키에는 sessionId라는 이름으로 abc가 저장되는 과정](./assets/session-roundtrip.png)

- **서버 세션**은 서버가 관리하는 로그인 상태임. 위 예시에선 서버 메모리나 Redis 등에 `abc`와 회원 번호 1004를 매핑해 둠.
- **세션 쿠키**는 `Expires`나 `Max-Age`를 따로 지정하지 않은 쿠키임. 위 쿠키가 여기에 해당함. 브라우저 세션이 끝나면 보통 사라지지만 세션 복원 시 살아날 수도 있음.
- **세션 스토리지**는 현재 탭에서 쓸 데이터를 JS로 저장하는 브라우저 저장소임. 이름에 세션이 들어간다고 서버가 여기에 로그인 정보를 넣어주진 않음.

여기서 탭 하나를 더 열어서 같은 사이트에 들어가면? 탭별로 세션 스토리지는 분리되는데 로그인은 유지될 수 있음. 같은 브라우저 프로필에서 두 탭 모두 동일한 세션 쿠키를 보낼 수 있기 때문임.

반대로 쿠키가 남아 있어도 서버에서 세션이 만료됐으면 로그인이 풀림. **쿠키의 수명과 서버에서 관리하는 세션의 수명은 따로 봐야 함.**

### 그럼 로컬 스토리지랑 세션 스토리지는 언제 쓰지?

브라우저에 값을 저장한다는 점은 다 똑같음. 이 중 `localStorage`와 `sessionStorage` 두 개를 묶어서 [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)라고 함. 키와 값을 문자열로 저장하고 JS에서 동기적으로 읽고 씀.

예를 들어 예약 화면에서 지역 필터는 다음 방문 때도 유지하고 싶고 예약 시간은 지금 작성 중인 탭에서만 유지하고 싶다고 가정해 보자.

```js
localStorage.setItem('region', '서울');
sessionStorage.setItem('selectedTime', '18:00');

fetch('/reservations');
```

그럼 위 요청에 서울이랑 18시도 같이 넘어갈까? **안 넘어감.** 둘 다 클라에서 읽어다가 쿼리나 요청 본문 등에 직접 넣어줘야 함.

| 저장 위치 | 범위와 유지 기간 | 서버에 자동 전송? | 어디에 쓰나? |
| --- | --- | --- | --- |
| 쿠키 | 도메인, 경로 등 전송 조건이 있음. 만료 설정에 따라 유지 | 조건이 맞으면 전송 | 세션 ID, 서버에서도 필요한 언어 설정 |
| 로컬 스토리지 | 같은 출처의 탭끼리 공유. 만료 시각이 없어 브라우저를 다시 열어도 보통 유지 | X | 테마, 마지막으로 선택한 지역 |
| [세션 스토리지](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) | 출처와 탭별로 분리. 새로고침해도 유지되고 탭을 닫으면 보통 삭제 | X | 예약 단계, 탭별 임시 입력값 |
| [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) | 출처별로 구조화된 데이터나 파일을 비동기로 저장하고 조회 | X | 오프라인에서 볼 매장 목록, 이미지 캐시 |
| [확장 프로그램 저장용량](https://developer.chrome.com/docs/extensions/reference/api/storage) | 크롬 확장 프로그램별 저장 공간. 저장 영역별로 유지 기간이 다름 | X | 확장 프로그램 옵션, 동기화할 설정 |

여기서 출처(origin)는 프로토콜, 호스트, 포트의 조합임. 예를 들어 `http://localhost:4321`과 `http://localhost:3000`은 포트가 달라서 Web Storage를 공유하지 않음. 근데 쿠키는 포트별로 분리되지 않음. 로컬에서 서버를 여러 개 띄웠을 때 헷갈릴 수 있는 부분임.

### 실제로 어디서 확인하지?

1. 개발자 도구 **Network → 로그인 요청 → Response Headers**에서 [Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)가 내려왔는지 확인.
2. **Application → 쿠키 → 해당 사이트**에서 저장 여부와 `HttpOnly`, `Secure`, `SameSite`, 만료 시각 확인.
3. **Network → 예약 목록 요청 → Request Headers**에서 실제로 `Cookie: sessionId=abc`가 붙었는지 확인.

서버가 내려준 것, 브라우저가 저장한 것, 다음 요청에 실린 것까지 따로 확인해야 함. 쿠키가 저장돼 있어도 요청 경로나 전송 조건이 안 맞으면 안 붙을 수 있음.


### 근데 HttpOnly면 JS에서 쿠키를 못 읽는 거 아닌가?

맞음. 근데 위에 작성한 코드에서도 내가 쿠키를 읽어서 요청에 넣어준 적이 없음. **쿠키를 읽어서 요청에 붙여준 주체가 브라우저임.**

![페이지 이동, 새로고침, 폼 제출, fetch 호출 시 전송 조건에 맞는 쿠키를 브라우저가 첨부](./assets/cookie-browser.png)

이게 편한 게 새로고침해서 페이지 자체를 다시 요청할 때도 쿠키가 같이 갈 수 있음. 클라에서 JS가 실행되기 전에도 서버에서 로그인 여부를 확인할 수 있는 이유임.

물론 모든 요청에 다 붙는 건 아님. 도메인, 경로, 만료 여부, `Secure`, `SameSite` 등의 조건이 맞아야 함. [fetch의 credentials](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#including_credentials) 기본값은 `same-origin`이라 다른 출처로 쿠키를 보낼 때는 `credentials: 'include'` 설정도 필요함.

## 2. Authorization: Bearer xyz

![Authorization은 헤더 이름, Bearer는 인증 스킴, xyz는 액세스 토큰](./assets/bearer-header.png)

여기서 `Authorization`은 요청 헤더 이름이고 `Bearer`는 인증 방식, 실제 액세스 토큰은 `xyz`임.

Bearer는 소지자라는 뜻. 놀이공원에서 무기명 자유이용권을 가지고 있는 사람이 해당 이용권으로 놀이기구를 탈 수 있는 것과 같음. 그래서 다른 사람이 내 토큰을 가져가면 그 사람도 해당 토큰에 부여된 권한을 사용할 수 있음.

![클라가 인증 서버에서 토큰을 발급받아 예약 API를 요청할 때 Authorization 헤더에 직접 지정하는 과정](./assets/bearer-flow.png)

클라에서 발급받은 토큰을 가지고 있다고 가정하면 아래와 같이 요청함.

```js
const accessToken = 'xyz';

fetch('/reservations', {
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
});
```

근데 axios도 interceptor에서 한 번 설정해 놓으면 알아서 붙지 않나?

![자동으로 인식되는 팔찌와 직접 꺼내 보여주는 이용권으로 비교한 두 전달 방식](./assets/083f87b2e5bffd44fe8c5257.png)

둘 다 API 호출하는 쪽에서는 매번 작성할 필요가 없음. 다만 axios의 경우 **내가 작성한 interceptor 코드가 실행되면서** 헤더에 넣어주는 거임. 해당 설정이 없는 다른 axios 인스턴스나 `fetch`로 호출하면? 저 코드에서 넣어주던 `Authorization` 헤더는 안 들어감.

![웹, iOS, Android, 다른 서버가 각각 발급받은 토큰으로 동일한 API 서버를 호출](./assets/api-clients.png)

이렇게 하면 웹이든 앱이든 다른 서버든 각자 발급받은 토큰을 필요한 API 요청에만 넣어줄 수 있음.

### 그럼 토큰은 로컬 스토리지에 들어가나?

![Set-Cookie 응답은 브라우저가 쿠키로 처리하고 JSON 응답의 토큰은 앱에서 보관하고 요청 헤더에 설정하는 예시](./assets/browser-storage.png)

로그인 응답 **본문**으로 `{ "access_token": "xyz" }`가 내려오면 일단 응답 데이터로 받은 게 전부임. 브라우저가 알아서 로컬 스토리지나 세션 스토리지에 넣어주지 않음.

JS 변수에만 들고 있으면 일반적인 새로고침 시 해당 값은 사라짐. 반면 `sessionStorage`에 직접 저장하면 새로고침해도 남아 있음. 그럼 새로고침해도 유지되니까 인증 값도 거기에 넣으면 되나? 이건 아래 보안 부분에서 다시 보자.

즉, 네트워크 탭에 `Authorization: Bearer xyz`가 찍혀 있다고 해서 그 값을 **어디에 저장해 뒀는지**까지 알 수는 없음.


### 그럼 xyz는 JWT인가?

`Bearer xyz`만 보고는 알 수 없음.

![불투명 토큰은 상태를 조회할 수 있고 서명된 JWT는 서명과 클레임을 검증할 수 있다](./assets/a557938df0e588d83f262e9e.png)

- **Opaque Token**은 토큰 값만 봐서는 어떤 권한이 있는지 알 수 없음. 서버에서 저장소를 조회하거나 [인증 서버에 해당 토큰이 유효한지 확인](https://www.rfc-editor.org/rfc/rfc7662)할 수 있음.
- **서명된 JWT**의 경우 토큰 안에 사용자나 권한에 대한 정보를 담을 수 있음.

아까 놀이공원 예시에서 이번에는 이용권 자체에 회원 번호, 이용 가능한 시간 등이 적혀 있고 위조 여부를 확인할 수 있는 도장까지 찍혀 있다고 보면 됨.

![이용권에 직접 적힌 정보와 도장을 확인해 입장 가능 여부를 판단하는 과정](./assets/edfd801ec79a99a1e7b385c5.png)

![서명된 JWT의 헤더, 페이로드, 서명과 페이로드에 들어가는 sub, scope, exp 예시](./assets/0f04ee2fc57e9c2e111dd5bd.png)

그럼 페이로드를 디코딩해서 `sub`가 1004면 1004번 회원의 예약 내역을 내려주면 되나?

내용은 누구나 읽을 수 있고 값을 바꿔서 보낼 수도 있음. 그래서 서버에서는 [서명, 발급자, 이 API에 발급된 토큰인지, 만료 시간 등을 검증](https://www.rfc-editor.org/rfc/rfc9068#section-4)해야 함. 예약 조회 권한이 있는지도 확인해야 함.

## 3. 두 요청을 비교해 보면

![예약 조회 시 세션 ID와 액세스 토큰을 누가 붙이고 서버에서 각각 어떻게 확인하는지 비교](./assets/compare.png)

| 구분 | Cookie: sessionId=abc | Authorization: Bearer xyz |
| --- | --- | --- |
| 어떤 값? | 세션 ID `abc` | 액세스 토큰 `xyz` |
| 어디에? | Cookie 요청 헤더 | Authorization 요청 헤더 |
| 누가? | 브라우저 | 클라 코드 또는 라이브러리 |
| 언제? | 쿠키 전송 조건이 맞을 때 | 해당 요청에 헤더를 설정했을 때 |
| 왜? | 로그인 시 생성한 세션을 이후 요청에서도 찾기 위해 | 해당 API에 접근할 권한이 있음을 증명하기 위해 |
| 서버에서 어떻게 확인? | 세션 조회 후 유효 여부와 사용자 확인 | 토큰 형식에 따라 상태 조회 또는 서명과 클레임 검증 |

추가로 1004번 회원이 로그인한 상태에서 1005번 회원의 예약 번호로 취소 요청을 보낸다면?

세션이나 토큰이 유효해도 남의 예약을 취소할 수 있으면 안 됨. **누가 요청했는지 확인하는 것(인증)과 해당 예약을 취소할 수 있는지 확인하는 것(인가)**은 별개임.

## 4. 그럼 xyz를 쿠키에 담으면?

위에서 `abc`랑 `xyz`도 다르고 헤더도 다르니 헷갈리는데, `xyz`는 그대로 두고 전달하는 위치만 바꿔보자.

```http
Set-Cookie: accessToken=xyz; Path=/; HttpOnly; Secure; SameSite=Lax
```

서버에서 위와 같이 내려주고 브라우저에 저장되면 이후 조건에 맞는 요청에는 아래와 같이 붙음.

```http
Cookie: accessToken=xyz
```

![동일한 xyz를 Authorization과 Cookie에서 각각 꺼내 같은 검증 로직에 전달하는 과정](./assets/same-token.png)

서버 코드로 보면 더 간단함.

```js
// 기존
const token = extractBearerToken(request.headers.authorization);

// 쿠키에 담는 경우 위 한 줄을 아래와 같이 변경
// const token = request.cookies.accessToken;

const identity = await validateAccessToken(token);
```

결국 `validateAccessToken`에 넘기는 값은 둘 다 `xyz`임. 기존에 JWT였다면 쿠키에 넣어도 JWT고, 불투명 토큰이었다면 그대로 불투명 토큰임. 서버에서 `Authorization`만 보고 있었다면 쿠키에서 꺼내도록 수정은 해줘야 함.

그리고 브라우저가 쿠키를 알아서 붙여주니 다른 사이트에서 유도한 요청에도 조건에 따라 인증 값이 같이 갈 수 있음. 예약 취소와 같이 상태를 변경하는 요청이라면 [CSRF](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF)도 고려해야 함. `HttpOnly`로 JS에서 쿠키 값을 못 읽게 하는 것과 브라우저가 요청에 쿠키를 보내는 건 별개임.

## 5. 그럼 보안상 어디에 저장하는 게 나을까?

예약을 취소한 적이 없는데 내 계정으로 예약 취소 요청이 들어갔다고 가정해 보자. 그럼 누가 내 세션 ID를 알아낸 건가?

**세션 ID를 몰라도 이런 일이 발생할 수 있음.**

### CSRF(Cross-Site Request Forgery) — 다른 사이트에서 내 예약을 취소한다고?

예약 사이트에 로그인한 상태에서 다른 사이트에 들어감. 근데 해당 사이트에서 예약 사이트로 폼을 제출했다고 가정해 보자.

여기서는 예약 취소 API가 일반 폼으로 보낼 수 있는 `POST /reservations/123/cancel`을 받는다고 가정함. 앞의 그림에 있는 `DELETE` 요청은 일반 HTML 폼으로 직접 보낼 수 없음.

![다른 사이트에서 보낸 폼 요청에 세션 쿠키가 붙었을 때 세션만 확인하면 취소가 처리될 수 있지만 CSRF 토큰을 검증하면 거절되는 예시](./assets/csrf-reservation.png)

1. 브라우저가 예약 사이트에 요청을 보냄. 쿠키 전송 조건이 맞으면 내 세션 쿠키도 같이 감.
2. 서버에서 `abc`로 조회하니 1004번 회원이 맞음. 123번 예약도 1004번 회원의 예약이 맞음.
3. 여기까지만 확인하고 처리하면? **나는 다른 사이트에 들어갔을 뿐인데 내 예약이 취소됨.**

이게 CSRF임. 다른 사이트에서 응답을 읽을 수 없어도 서버에서 취소 처리가 끝나면 이미 문제가 발생한 거임. 그래서 CORS로 응답 읽기를 막았다고 안심할 수 없음.

### 근데 위에서 SameSite=Lax로 설정했는데도 저게 되나?

위에서처럼 **명시적으로 `SameSite=Lax`를 설정했다면 다른 사이트에서 보낸 일반적인 폼 POST에는 해당 쿠키가 붙지 않음.** 그림은 `SameSite=None; Secure`이고 브라우저도 쿠키 전송을 허용한 경우임.

| 설정 | 다른 사이트에서 예약 사이트로 요청한다면? |
| --- | --- |
| `Strict` | 외부 사이트에서 링크를 타고 들어오는 첫 요청에도 해당 쿠키가 안 붙음 |
| `Lax` | 링크를 눌러 페이지 자체를 여는 GET 요청에는 붙을 수 있음. 다른 사이트의 폼 POST에는 안 붙음 |
| `None; Secure` | HTTPS에서 사이트 간 전송을 허용함. 브라우저의 서드 파티 쿠키 정책 등으로 제한될 수 있음 |

그럼 예약 취소를 GET으로 만들어 놓고 링크만 누르면 취소되게 해놨다면? `Lax`여도 쿠키가 붙을 수 있음. **조회용 GET 요청으로 예약 취소 같은 상태 변경을 처리하면 안 되는 이유임.**

그리고 같은 사이트와 같은 출처도 다름. `https://app.example.com`과 `https://api.example.com`은 출처는 달라도 같은 사이트임. `SameSite`만으로 두 출처를 구분해 막을 수는 없음.

- 서버에서는 프레임워크의 [CSRF 방어 기능](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)을 사용하고 상태 변경 요청에서 검증함.
- 예를 들어 서버에서 세션에 연결된 예측하기 어려운 CSRF 토큰을 발급. 클라가 폼 필드나 별도 요청 헤더에 넣어 보내면 서버는 토큰이 없거나 다를 경우 거절함. 다른 사이트가 폼을 제출하더라도 정상 페이지에서 받은 토큰 값까지 알아서 붙진 않음.
- 서버에서 `Origin`을 허용한 출처와 비교하는 방법도 있음. `SameSite`도 서비스 흐름에 맞춰 함께 설정함.

그럼 `Authorization`만 받는 API는? 다른 사이트에서 폼을 제출해도 우리 앱의 axios interceptor가 실행되진 않음. 브라우저가 `Bearer xyz`를 알아서 붙여주지도 않으니 위와 같은 CSRF가 성립하기 어려움. 단, 같은 API가 쿠키만으로도 인증을 허용한다면 쿠키 쪽은 여전히 확인해야 함.

### XSS(Cross-Site Scripting) — 이번에는 예약 사이트 안에서 실행된다면?

예약 상세 화면에 누군가 입력한 메모를 보여준다고 가정해 보자.

```js
// 입력값을 HTML로 해석함
memoElement.innerHTML = reservation.memo;

// 단순히 메모 내용을 텍스트로 보여줄 거라면
memoElement.textContent = reservation.memo;
```

첫 번째 방식으로 신뢰할 수 없는 값을 그대로 넣으면 브라우저가 메모에 포함된 마크업을 해석하면서 악성 JS가 실행될 수 있음. 이 경우 **내가 로그인한 예약 사이트 안에서** 코드가 실행됨.

![예약 화면에서 악성 JS가 실행되면 웹 스토리지의 토큰은 읽을 수 있고 HttpOnly 쿠키는 직접 읽지 못해도 인증된 요청은 보낼 수 있다](./assets/xss-reservation.png)

| 어디에 보관했나? | 예약 사이트에서 악성 JS가 실행되면? |
| --- | --- |
| `localStorage` | JS로 토큰 값을 읽을 수 있음. 브라우저를 다시 열어도 토큰이 남아 있을 수 있음 |
| `sessionStorage` | 해당 탭에서 읽을 수 있음. 탭을 닫으면 사라져도 이미 복사된 값은 서버에서 만료되거나 폐기될 때까지 사용될 수 있음 |
| 일반 쿠키 | 현재 문서에서 접근 가능한 쿠키라면 `document.cookie`로 읽을 수 있음 |
| `HttpOnly` 쿠키 | JS로 값 자체를 직접 읽지 못함. 단, 같은 사이트 안에서 쿠키가 붙는 요청을 보낼 수 있음 |
| JS 메모리 | 영구 저장은 피할 수 있지만 실행 중인 앱의 기능이나 요청이 악용될 수 있음 |

그럼 `HttpOnly`로 해놨으면 예약 취소는 못 하나?

처음에 `fetch('/reservations')` 한 줄로 내 예약 목록을 가져왔음. 내가 쿠키 값을 몰라도 브라우저가 붙여줬는데 악성 JS가 같은 요청을 해도 마찬가지임. 정상 페이지에서 접근 가능한 CSRF 토큰도 읽을 수 있어 CSRF 방어만으로 XSS까지 막을 수는 없음.

그래서 [XSS 방어](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)는 값을 화면에 뿌리는 부분부터 봐야 함.

- 단순 텍스트는 `textContent`나 React의 `{memo}`처럼 기본 이스케이프를 활용함.
- 에디터 본문처럼 HTML이 꼭 필요하면 DOMPurify 같은 검증된 도구로 허용할 태그와 속성을 제한하고 정제함. `dangerouslySetInnerHTML`에 원문을 그대로 넣지 않음.
- CSP(Content Security Policy)로 실행 가능한 스크립트를 제한해 방어를 보강함.

### 그럼 예약 서비스에서는 어떻게 가져갈까?

같은 출처의 웹 서비스이고 서버에서 세션 관리가 가능하다고 가정해 보자.

```http
Set-Cookie: __Host-sessionId=abc; Path=/; Secure; HttpOnly; SameSite=Lax
```

- `Secure`는 HTTPS로만 쿠키를 전송하도록 제한함. `HttpOnly`는 JS에서 쿠키 값을 읽는 걸 제한함. `SameSite`는 다른 사이트에서 시작된 요청에 쿠키가 붙는 조건을 제한함.
- `__Host-` 접두사는 HTTPS에서 `Secure`, `Path=/`, `Domain` 미지정 조건을 강제해서 쿠키 범위를 발급한 호스트로 한정함. 실제 세션 ID는 예시의 `abc` 대신 예측하기 어려운 값을 사용함.
- 예약 취소 시에는 CSRF 검증과 해당 예약에 대한 권한 확인을 서버에서 진행함. 로그아웃 시에는 쿠키도 지우고 서버 세션도 무효화함.
- 지역 필터는 로컬 스토리지, 이번 탭의 예약 시간은 세션 스토리지에 저장. 로그인에 쓰는 세션 ID나 장기간 유효한 토큰은 [JS로 읽을 수 있는 Web Storage에 보관하지 않는 방향](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#storage-apis)으로 가겠음.

## 정리


![세션 ID와 토큰의 종류, 요청에서 전달하는 위치, 서버의 검증 방식 구분](./assets/auth-map.png)

정리하면 **무슨 값을 보내는지, 어디에 담아서 누가 보내는지, 서버에서 그 값을 어떻게 검증하는지**를 각각 나눠서 보면 됨.

처음에 작성한 `fetch('/reservations')` 한 줄만 봐서는 세션 ID를 보내는지 액세스 토큰을 보내는지 알 수 없음. 둘 다 [쿠키](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies)에 담을 수 있으니까.
