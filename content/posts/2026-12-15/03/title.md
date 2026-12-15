---
title: "디자인 시스템은 기본적으로 빨라야 합니다"
summary: "국가 선택기를 열고 체크박스 100개를 한꺼번에 선택하는 실험을 통해 공용 컴포넌트가 앱의 응답 속도에 미치는 영향을 살펴본다."
level: 표준 # 기초 / 표준 / 전문
---

[번역 · TapK](https://velog.io/@tap_kim/design-systems-should-be-fast-by-default) · [원문 · Den Odell](https://denodell.com/blog/design-systems-should-be-fast-by-default)

## 배운 점

가입 폼에서 국가 선택기를 열 때는 Ant Design이 Material UI보다 빨랐다. 그런데 메일 100개를 전체 선택할 때는 Ant Design이 6배나 오래 걸렸다. 둘 다 React로 만들었는데 왜 결과가 뒤집혔을까?

Den Odell이 디자인 시스템 10개를 비교한 결과 중 일부다. 저자는 Chrome에서 CPU 속도를 4분의 1로 낮추고 각 디자인 시스템의 프로덕션 빌드로 같은 동작을 세 번씩 실행했다. 표의 값은 클릭 후 애니메이션까지 포함해 **메인 스레드가 일한 누적 시간의 중앙값**이다.

| 디자인 시스템 | 기반 기술 | 국가 249개 목록 열기 | 체크박스 100개 전체 선택 |
| --- | --- | ---: | ---: |
| Fluent | FAST | 61ms | 29ms |
| Carbon | Lit | 63ms | 41ms |
| Ant Design | React | 134ms | 421ms |
| UI5 | SAP 자체 프레임워크 | 157ms | 70ms |
| Material UI | React | 208ms | 70ms |
| React Spectrum | React | 227ms | 298ms |
| Ionic | Stencil | 1,266ms | 104ms |

여기서 메인 스레드는 어디에 있을까? Chrome에서 주소창 입력은 [브라우저 프로세스의 UI 스레드](https://developer.chrome.com/blog/inside-browser-part2?hl=ko#it_starts_with_a_browser_process)가 처리한다. 페이지 안에서 드롭다운을 클릭하면 [렌더러 프로세스의 메인 스레드](https://developer.chrome.com/blog/inside-browser-part3?hl=ko#renderer_processes_handle_web_contents)가 이벤트 핸들러를 실행하고 스타일과 레이아웃을 계산한다. 이 작업이 길어지면 다음 입력 처리와 화면 갱신도 밀린다.

## 긴 드롭다운을 만들 때는 처음에 몇 개를 그릴까?

국가 선택기를 열자 Material UI는 DOM 요소가 약 250개 늘었고 Ant Design은 약 40개 늘었다. Ant Design은 화면에 들어오는 구간만 렌더링하고 스크롤할 때 그 구간을 바꾸는 **가상화**를 썼다. 처음부터 249개 전부의 스타일과 위치를 계산할 필요가 없다.

긴 메뉴나 테이블을 만들 때도 한 화면에 10행만 보인다면 그 주변부터 그리면 된다. 다만 화면 밖 행이 DOM에서 사라지므로 방향키로 다음 행에 갈 수 있는지, 스크린 리더가 현재 항목을 읽는지 확인해야 한다. Ant Design은 강조된 옵션의 복사본을 DOM에 따로 남겼다.

## 옵션을 하나 추가할 때 앞의 옵션까지 다시 볼 필요가 있을까?

옵션을 50개에서 249개로 늘리자 Fluent는 41ms에서 61ms로, Ionic은 203ms에서 1,266ms로 늘었다. [Fluent 실험 코드](https://github.com/denodell/design-system-performance-tests/blob/main/design-systems/fluent/setup.js)에서는 클릭 전에 목록 안에 옵션을 이미 넣어 둔다. Ionic은 열 때 팝오버에 라디오 버튼을 하나씩 추가했다.

Ionic은 Shadow DOM을 쓰지 않는 `ion-radio-group`에 Stencil의 슬롯 보정 기능을 켜 둔 상태였다. 슬롯은 자식 요소가 표시될 자리다. 새 버튼이 들어갈 슬롯과 위치를 찾고, 슬롯이 비었을 때 보여 줄 내용이 필요한지 확인하느라 기존 항목을 세 번 훑었다. 249번째 버튼 하나를 넣을 때도 앞의 248개를 세 번 살펴본 셈이다.

세 번 중 한 번의 순회만 따져도 전체 목록을 만드는 동안 `1 + 2 + … + (n - 1)`번 확인한다. 이미 항목이 있는 슬롯에 하나를 더 넣을 때는 빈 상태인지 다시 검사할 이유가 없다. 저자가 별도 실험용 컴포넌트에서 이 세 번째 검사를 빼고 요소 2,000개를 추가하자 약 7배 빨라졌다.

그럼 Fluent처럼 미리 만들어 두면 될까? UI5도 옵션을 미리 넣어 뒀지만 숨겨 둔 팝오버를 여는 순간 내부 요소 약 1,500개의 스타일을 계산했다. **클릭할 때 요소를 새로 만드는지, 기존 요소를 다시 훑는지, 숨긴 요소의 스타일을 한꺼번에 계산하는지**에 따라 손볼 곳이 달라진다.

## 가상화한 목록도 느리다면 높이를 읽는 순서를 본다

React Spectrum은 가상화를 썼는데도 227ms가 걸렸다. 옵션을 절반으로 줄여도 시간은 비슷했다. 내부의 React Aria가 보이는 항목마다 높이 설정을 지우고 바로 크기를 읽고 있었다. 브라우저는 최신 높이를 알려 주려면 방금 바뀐 스타일을 반영해 레이아웃을 다시 계산해야 한다. 이 과정이 반복되는 게 **레이아웃 스래싱**이다.

가변 높이 목록에서 각 행의 원래 높이를 구한다면 아래처럼 순서를 바꿀 수 있다.

```ts
// 행마다 스타일을 바꾼 직후 크기를 읽는다.
const measureOneByOne = (rows: HTMLElement[]) =>
  rows.map((row) => {
    row.style.removeProperty('height')
    return row.offsetHeight
  })

// 모든 행의 스타일을 먼저 바꾸고 크기를 모아서 읽는다.
const measureTogether = (rows: HTMLElement[]) => {
  rows.forEach((row) => row.style.removeProperty('height'))
  return rows.map((row) => row.offsetHeight)
}
```

두 번째 코드는 배열을 두 번 돈다. 대신 첫 번째 높이를 읽을 때 레이아웃을 계산하고 나면, 다음 행을 읽을 때까지 스타일이 바뀌지 않아 계산 결과를 재사용할 수 있다.

## 전체 선택을 누르면 100개가 다 움직여야 할까?

Ant Design의 전체 선택에 든 421ms 중 JavaScript 실행은 3분의 1도 안 됐다. 체크박스 100개의 배경색과 테두리 색이 동시에 바뀌면서 브라우저가 매 프레임 다시 그렸다. 저자가 테스트 페이지에서 전환 효과와 애니메이션을 끄자 작업 시간이 기존의 3분의 1 미만으로 줄었다. 효과를 켰을 때 가장 긴 프레임은 78ms였다. 여러 프레임에 걸친 작업을 더한 값이 421ms다.

메일함이라면 직접 누른 상단 체크박스에만 효과를 주고, 아래 100개는 즉시 선택 상태로 바꾸겠다. 색이 서서히 채워지는 효과가 필요하면 미리 색을 채운 레이어의 `opacity`를 바꾸는 방법도 있다. [합성 스레드](https://developer.chrome.com/blog/inside-browser-part3?hl=ko#raster_and_composite_off_of_the_main_thread)가 이미 그린 레이어를 재사용할 수 있으면 프레임마다 다시 칠하는 비용이 줄어든다.

## 공용 컴포넌트의 기본 동작을 정할 때

앞으로 공용 Select를 만들면 닫힌 상태로 화면에 뜨는 시간과 사용자가 눌러서 목록이 열리는 시간을 따로 재보겠다. [저자의 성능 테스트](https://github.com/denodell/design-system-performance-tests/blob/main/shared/tests.js)처럼 옵션을 125개에서 250개로 늘려 보는 것도 좋다. 두 배로 늘렸을 때 시간이 2.5배 이상 걸리면 실패하도록 한 건 Ionic처럼 항목을 추가할수록 한 번의 추가에 드는 시간이 길어지는 경우를 찾기 위해서다.

이렇게 측정해서 목록이 어느 길이부터 느려지는지 알면 그때부터 Select가 알아서 가상화를 켜도록 만들 수 있다. 전체 선택 시 개별 애니메이션을 생략하는 것도 같은 원리다. 공용 컴포넌트에서 한 번 정해 두면 가입 폼이나 메일함을 만드는 사람이 매번 최적화 옵션을 찾아 켤 필요가 없다.
