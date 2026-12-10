---
title: "검색 시스템 설계"
summary: "빠르게 바뀌는 검색어와 순서가 뒤바뀐 응답을 다루며, 캐시와 무한 스크롤이 있는 검색 시스템의 설계와 검증 방법을 설명하는 문제."
level: 전문
format: fe-quiz
---

## Q2. 시니어 · 검색 시스템 설계

검색어를 A → B → A 순서로 빠르게 변경했습니다. 각 API 응답이 요청 순서와 다르게 도착하고, 검색 결과는 무한 스크롤을 지원합니다. 일부 응답은 캐시되어 있습니다.

이때 최신 검색 결과의 정확성을 보장하면서 불필요한 요청과 렌더링을 줄이려면 어떻게 설계하시겠습니까? 선택한 방식의 한계와 검증 방법도 설명해주세요.

평가 관점: 비동기 상태 일관성, 캐시, 사용자 경험, 테스트 전략.

참고: [Amazon FE 면접 공식 가이드](https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/front-end-engineer) · [네이버 통합검색 성능 사례](https://d2.naver.com/helloworld/9582944?utm_source=chatgpt.com). 실제 기출을 단정한 것이 아닌 트렌드 기반 예상 질문이야.

### 내 답변

#### 비동기 상태 일관성

검색어를 `A → B → A`로 바꿨을 때 모든 응답을 같은 상태에 넣으면, 늦게 도착한 `B`가 마지막 `A`의 화면을 덮어쓸 수 있다. 먼저 화면은 현재 검색의 `queryKey`에 해당하는 데이터만 보게 한다. 키에는 `['search', { query, filters, sort }]`처럼 결과를 바꾸는 조건을 모두 포함한다. `B`가 늦게 도착해도 `B`의 캐시에만 영향을 준다.

화면에서 더 이상 쓰지 않는 요청은 `queryFn`이 받은 `signal`을 `fetch`에 넘겨 취소할 수 있게 한다. 취소는 불필요한 작업을 줄이는 수단이다. [TanStack Query의 쿼리 취소](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)

요청을 직접 관리한다면, 같은 검색 키에 대해 실제로 새 요청을 보낼 때만 요청 ID를 올리고 그 키의 마지막 요청과 일치하는 응답만 반영할 수 있다. 검색어만 비교하면 첫 번째 `A`와 두 번째 `A`를 구분할 수 없다. 요청 ID는 캐시 키에 넣지 않으므로 신선한 `A` 캐시는 그대로 재사용한다.

#### 캐시와 사용자 경험

TanStack Query는 `queryKey`를 같은 키에서 같은 값이 나오는 `queryHash`로 변환한다. 내부의 `QueryCache`는 이 문자열을 키로 쓰는 `Map<string, Query>`로 쿼리를 보관한다. 같은 조건으로 `A`를 다시 검색하면 이전에 받아 둔 결과를 바로 보여줄 수 있다. 캐시가 `staleTime` 이내라면 일반적인 재진입에서 재요청을 피하고, 오래된 캐시라면 결과를 먼저 보여주면서 백그라운드에서 갱신한다. [Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) · [QueryCache 소스](https://github.com/TanStack/query/blob/main/packages/query-core/src/queryCache.ts) · [기본 동작](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)

자동 검색이라면 입력값은 즉시 표시하고 검색 요청에 쓰는 값만 짧게 디바운스한다. 입력값과 표시 중인 결과의 검색어가 다를 때는 어떤 검색어의 결과인지 알 수 있게 표시한다. 결과 목록과 갱신 표시를 나누고, 목록에는 필요한 데이터만 넘긴다. 응답의 값이 그대로라면 TanStack Query의 구조적 공유로 기존 데이터 참조를 유지할 수 있다. [렌더링 최적화](https://tanstack.com/query/latest/docs/framework/react/guides/render-optimizations)

#### 무한 스크롤

`useInfiniteQuery`로 검색 조건마다 페이지 묶음을 분리한다. 서버가 마지막 응답에 준 다음 커서를 `getNextPageParam`으로 연결한다. 화면에서 목록 끝을 감지하면 `hasNextPage && !isFetching`을 확인하고 `fetchNextPage()`를 호출한다. 늦게 도착한 `B`의 다음 페이지가 `A`의 목록에 합쳐지면 안 된다. 검색 조건이 바뀌면 스크롤을 맨 위로 돌리고, 캐시가 없는 검색은 첫 페이지부터 읽는다. [Infinite Queries](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries)

#### 선택한 방식의 한계

디바운스는 요청 수를 줄이지만 첫 결과를 보는 시점을 늦춘다. 요청을 취소해도 이미 서버가 시작한 작업까지 멈춘다고 보장할 수 없다. 또 `staleTime`을 길게 두면 재요청은 줄지만 최신 서버 데이터가 화면에 늦게 반영될 수 있다. 검색어가 맞는 결과를 보여주는 것과 서버의 가장 최신 데이터를 보여주는 것은 따로 판단해야 한다.

검색어와 페이지가 계속 쌓이면 캐시의 메모리 사용량이 늘 수 있다. TanStack Query는 구독하는 화면이 없어져 **비활성화된 쿼리**를 `gcTime` 뒤에 캐시에서 제거한다. 기본값은 클라이언트에서 5분이다. `gcTime`은 전체 캐시의 용량 상한이 아니므로, 한 검색에서 페이지가 많이 쌓이면 `maxPages`로 보관 페이지 수도 제한할 수 있다. 오래된 페이지를 버리면 다시 위로 스크롤할 때 재요청이 필요할 수 있다. [캐시 기본값](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults) · [페이지 보관 제한](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries)

#### 검증 방법

- API 모킹으로 첫 번째 `A`, `B`, 두 번째 `A`의 응답을 원하는 순서로 완료시킨다. 요청이나 응답이 순서대로 오는지가 아니라, 늦은 `B`가 마지막 `A`의 화면을 덮어쓰지 않는지 확인한다. 마지막 `A`에 새 응답을 요구하는 경우에는 첫 번째 `A`도 늦게 도착하게 해 확인한다.
- 신선한 `A` 캐시가 있으면 재진입할 때 결과가 즉시 보이고 중복 요청이 없는지 확인한다. 오래된 캐시에서는 기존 결과를 보여주면서 재검증하는지 따로 확인한다.
- `B`의 다음 페이지를 요청한 상태에서 `A`로 바꿔 페이지가 섞이지 않는지 확인한다. 목록 끝에 연속으로 도달해도 같은 커서의 요청이 중복되지 않는지 검사한다.
- 같은 입력 시나리오에서 네트워크 호출 수를 세고 React Profiler로 결과 목록의 렌더 횟수를 비교한다.
