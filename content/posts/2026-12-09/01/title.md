---
title: "BroadcastChannel로 브라우저 탭 동기화하기"
summary: "두 탭의 테마와 로그아웃 화면을 맞추는 예제로 storage 이벤트가 발생하는 조건과 BroadcastChannel의 메시지 전달 방식을 비교했다."
level: 표준 # 기초 / 표준 / 전문
---

[원문 · DEV Community](https://dev.to/parsajiravand/stop-using-the-localstorage-hack-to-sync-browser-tabs-broadcastchannel-does-it-natively-4an9?via=dailydev)

## 테마를 저장하면 옆 탭 화면도 바뀔까?

처음 든 질문은 “같은 사이트의 두 탭이 localStorage를 공유하는데 왜 BroadcastChannel이 필요하지?”였다. 같은 브라우저에서 같은 출처의 페이지를 두 탭에 열었다고 하자. 1번 탭이 테마를 `light`로 저장하면 2번 탭에서도 그 값을 읽을 수 있다. 그런데 2번 탭 화면에는 여전히 다크 모드가 보일 수 있다. 이미 그려진 화면이 저장소를 다시 읽는 시점은 앱 코드가 정하기 때문이다.

```js
// 두 탭 모두 페이지를 열 때 실행한다.
function applyTheme(theme) {
  document.documentElement.style.colorScheme = theme
}

applyTheme(localStorage.getItem('theme') ?? 'light')

window.addEventListener('storage', (event) => {
  if (event.storageArea === localStorage && event.key === 'theme') {
    applyTheme(event.newValue ?? 'light')
  }
})

// 사용자가 테마를 바꾼 탭에서 호출한다.
function selectTheme(theme) {
  applyTheme(theme)
  localStorage.setItem('theme', theme)
}
```

1번 탭에서 버튼을 누르면 그 탭은 클릭 처리 중에 테마를 바꾼다. 저장값이 달라지면 브라우저가 2번 탭의 `window`에 `storage` 이벤트를 보낸다. 1번 탭이 신호를 한 번 더 보낼 필요는 없다. 나중에 새 탭을 열어도 테마 초기화 코드가 저장된 값을 읽는다. [MDN · storage 이벤트](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event)

## 같은 값을 두 번 쓰면 어떻게 될까?

헷갈렸던 건 `addEventListener`를 걸어 놓으면 `setItem()`을 호출할 때마다 리스너가 실행될 것 같다는 점이었다. `logout` 키가 비어 있는 상태에서 다음 두 줄을 차례로 보면 차이가 보인다.

```js
localStorage.setItem('logout', 'yes') // 없음 → 'yes'로 변경
localStorage.setItem('logout', 'yes') // 이미 'yes'이므로 변경 없음
```

첫 줄에서 다른 탭에 이벤트가 간다. 두 번째 줄에서는 브라우저가 기존 문자열과 새 문자열이 같다는 걸 확인하고 작업을 끝낸다. 수신 탭에 이벤트 자체가 생기지 않는다. 매번 UUID를 저장하면 값이 달라지니 반복 알림도 구현할 수 있다. 반대로 앱이 원래 로그인과 로그아웃 때 값을 번갈아 바꾼다면 UUID까지 만들 이유가 없다. [HTML 표준 · setItem](https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem-dev)

## 로그아웃 알림에는 어느 쪽을 쓸까?

로그인할 때 화면 표시용 `currentUser`를 저장하는 앱이라면, 로그아웃할 때 그 키를 지우고 다른 탭에서 삭제 이벤트를 받아도 된다. 반면 서버 세션과 쿠키만 쓰는 앱에서는 로그아웃해도 localStorage에 바뀌는 값이 없다. 이때는 아래처럼 열린 탭에 직접 메시지를 보낼 수 있다.

```js
// 각 탭에서 한 번 실행한다.
const auth = new BroadcastChannel('auth')

auth.onmessage = (event) => {
  if (event.data === 'logout') showLoginScreen()
}

// 로그아웃 버튼을 누른 탭에서 실행한다.
async function logout() {
  const response = await fetch('/api/logout', { method: 'POST' })
  if (!response.ok) throw new Error('로그아웃 실패')

  auth.postMessage('logout')
  showLoginScreen()
}
```

여기서 서버 세션을 끝내는 일은 로그아웃 API가 맡고, `showLoginScreen()`은 각 탭의 화면을 갱신한다. 같은 채널에 `'logout'`을 두 번 보내면 이미 듣고 있던 다른 탭에는 메시지가 두 번 전달된다. 나중에 연 탭에는 지난 메시지가 남지 않으므로, 처음 열 때는 서버에서 현재 로그인 상태를 확인해야 한다. Web Worker도 같은 채널에 참여할 수 있어서 작업 완료를 여러 탭에 알릴 때 쓸 수 있다. [MDN · Broadcast Channel API](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API)

다음에 탭 동기화를 구현할 때는 “나중에 연 탭도 이 값을 알아야 하나?”부터 생각해 보려고 한다. 테마라면 값을 저장하고 변경을 들으면 된다. 이미 열린 목록 화면에 “방금 같은 글을 또 저장했으니 다시 읽어 줘”라고 전하고 싶다면, 저장할 값을 따로 만들어 내는 것보다 메시지를 한 번 보내는 쪽이 자연스럽다.
