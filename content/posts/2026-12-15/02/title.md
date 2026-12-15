---
title: "추천 목록이 바뀌는 순간의 Enter"
summary: "추천 목록이 갱신될 때 한글 조합 확정, 추천어 선택, 검색 실행을 구분하고 키보드·터치·스크린리더로 검증하는 문제."
level: 전문
format: quiz
---

## 2. 시니어 | 추천 목록이 바뀌는 순간의 Enter

상품 검색창에서 사용자가 방향키로 추천어를 가리키고 있습니다. 새 응답으로 목록을 갱신하자 그 추천어가 사라졌고, 바로 그때 사용자는 마지막 한글 글자를 확정하려고 Enter를 눌렀습니다.

엉뚱한 추천어가 선택되거나 검색이 두 번 실행되지 않도록 상태와 이벤트를 어떻게 설계하겠어요? 키보드·터치·스크린리더에서 어떻게 검증할지도 설명해 주세요.

**평가 포인트** · 조합 확정·추천 선택·검색 실행의 구분, 목록 교체 시 포커스, 실제 한글 입력기로 검증할 케이스.

### 내 답변

이 상황에서는 **마지막 한글만 확정되고, 추천어 선택도 검색도 일어나지 않아야 한다.** 검색창에 입력한 값은 그대로 두고 사라진 추천어의 강조 표시만 없앤다.

#### 목록이 바뀌면 제일 위에 있는 추천어로 옮기면 되지 않나?

검색창에 ‘아이폰’을 입력하고 방향키로 ‘아이폰 케이스’를 가리키고 있다고 해보자.

| 위치 | 기존 목록 | 새 응답으로 바뀐 목록 |
| --- | --- | --- |
| 1 | 아이폰 17 | 아이폰 충전기 |
| 2 | **아이폰 케이스** | 아이폰 프로 |
| 3 | 아이폰 충전기 | 아이폰 17 |

두 번째라는 위치를 기억하면 ‘아이폰 프로’가 선택된다. 그럼 무조건 첫 번째로 옮기면? 이번엔 내가 가리킨 적도 없는 ‘아이폰 충전기’가 선택된다.

그래서 검색창에 입력한 값(`inputValue`)과 방향키로 가리키고 있는 추천어의 고유 ID(`activeId`)를 따로 관리한다. 방향키로 추천어를 훑어보는 동안에는 검색창의 ‘아이폰’이 바뀌지 않는다.

추천 API를 호출할 때마다 요청 번호를 부여하고 현재 검색어의 최신 응답만 반영한다. 이때 목록과 활성 ID를 한 번에 갱신한다.

```js
function updateSuggestions(state, response) {
  if (response.requestId !== state.latestRequestId) return state;

  const items = response.items;
  const stillExists = items.some(item => item.id === state.activeId);

  return { ...state, items, activeId: stillExists ? state.activeId : null };
}
```

같은 검색어에서 순서만 바뀌면 기존 ID를 유지한다. 사용자가 검색어 자체를 바꾸면 새 요청을 보내기 전이라도 이전 요청을 무효화하고 목록과 활성 ID를 비운다.

#### Enter를 눌렀을 때 뭘 먼저 확인할까?

우선 한글 조합 중인지 확인한다. 여기서는 추천어를 선택하면 검색창에 해당 문구를 채우고 목록을 닫는 방식으로 정했다.

| 우선순위 | Enter를 누른 상황 | 처리 |
| --- | --- | --- |
| 1 | 한글 입력기(IME)가 글자를 조합 중 | 글자 확정은 입력기에 맡긴다. 추천어 선택과 검색은 건너뛴다. |
| 2 | 조합이 끝났고 열린 목록에 활성 ID가 있음 | `preventDefault()`로 폼 제출을 막고 추천어만 입력창에 채운다. |
| 3 | 조합이 끝났고 활성 추천어가 없음 | 폼을 제출한다. 검색 API는 `onSubmit`에서만 호출한다. |

그럼 한글 조합이 끝나는 `compositionend`에서 바로 검색하면 되지 않나? ‘아이폰’을 계속 입력하는 중에도 앞 글자의 조합이 끝날 수 있다. 그래서 이때는 조합 상태만 해제한다. **글자를 다 만들었다고 검색어까지 다 썼다는 의미는 아니다.**

React에서는 `compositionstart`와 `compositionend`로 조합 상태를 관리하고, 키 이벤트에서도 `e.nativeEvent.isComposing`을 확인한다. 조합 종료가 먼저 들어오는 환경에서는 `keyCode === 229`도 보조로 확인한다. 조합 중 방향키도 IME가 후보를 고르는 데 쓸 수 있으니 추천 목록을 이동시키지 않는다. [MDN의 keydown과 IME 처리](https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event#keydown_events_with_ime)

#### 검색창에 포커스가 있는데 스크린리더는 어떻게 추천어를 읽을까?

방향키를 누를 때마다 추천어로 실제 포커스를 옮기면 글자를 더 입력하려고 검색창으로 다시 돌아와야 한다. 그래서 DOM 포커스는 검색창에 두고 `aria-activedescendant`로 현재 가리키는 추천어의 ID를 알려준다.

```jsx
const activeItem = isOpen && items.find(item => item.id === activeId);

<input
  role="combobox"
  aria-label="상품 검색"
  aria-autocomplete="list"
  aria-expanded={isOpen}
  aria-controls="suggestions"
  aria-activedescendant={activeItem ? 'option-' + activeItem.id : undefined}
/>
<ul id="suggestions" role="listbox" hidden={!isOpen}>
  {items.map(item => (
    <li key={item.id} id={'option-' + item.id} role="option"
        aria-selected={item.id === activeId}>
      {item.label}
    </li>
  ))}
</ul>
```

예를 들어 ‘아이폰 케이스’의 ID가 102라면 검색창에서 `option-102`를 가리킨다. 새 목록에서 102가 사라지면 같은 렌더링에서 강조 표시와 `aria-activedescendant`를 같이 제거한다. 이후 방향키를 눌렀을 때 다시 추천어를 가리키면 된다. [W3C의 Combobox 예시](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/)

#### 어떻게 검증할까?

추천 API 응답 시점을 직접 조절해서 Enter 직전과 직후에 ‘아이폰 케이스’가 사라지게 해본다. 이때 추천 목록을 가져오는 요청과 실제 상품 검색 요청은 구분해서 센다.

| 환경 | 확인할 내용 |
| --- | --- |
| 키보드 | 추천어 순서만 바뀌면 같은 항목을 계속 가리키는지, 사라지면 강조가 풀리고 검색창에 커서가 남는지 확인한다. |
| 실제 한글 입력기 | Windows와 macOS에서 ‘아이폰’의 ‘폰’을 조합하다 Enter를 누른다. 추천어 선택 0회, 상품 검색 0회여야 한다. 이후 활성 항목 없이 Enter를 다시 누르면 ‘아이폰’으로 딱 한 번 검색돼야 한다. |
| 추천어 선택 | 조합이 끝난 뒤 방향키와 Enter로 추천어를 선택하면 입력값만 바뀌고, 검색 버튼을 누르면 선택한 문구로 한 번만 검색돼야 한다. |
| 터치 | ‘아이폰 케이스’에 손을 댄 뒤 목록을 바꾼다. 누른 항목과 손을 뗀 위치의 항목 ID가 다르면 선택을 취소한다. 정상 탭은 한 번만 처리하고 스크롤은 선택으로 처리하지 않는다. |
| 스크린리더 | NVDA와 VoiceOver에서 방향키로 이동할 때 읽어주는 추천어와 화면 강조가 일치하는지, 삭제된 항목을 계속 가리키지 않는지 확인한다. |

특히 한글 입력은 브라우저마다 이벤트 순서가 다를 수 있다. 실제 한글 입력기로 조합을 확정할 때와 취소할 때 모두 추천어가 선택되거나 검색이 실행되지 않는지 확인한다.
