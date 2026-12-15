# 코드 구조와 변경 안내

글을 쓰려면 [처음 사용 가이드](../../가이드.md), Gemini의 판단 기준을 바꾸려면 [학습 리뷰 기준](../study-review.md)을 먼저 읽는다. 여기서는 코드와 설정의 위치를 설명한다.

## 어디를 바꾸면 될까

| 변경 목적 | 기준이 되는 파일 | 적용하는 곳 |
| --- | --- | --- |
| 일반 글·퀴즈의 초기 본문 | [draft.ts](../../libs/journal/notes/draft.ts) | CLI와 편집기가 같은 함수를 호출한다. [일반 글 예시](../daily.md)와 [퀴즈 예시](../quiz.md)도 함께 맞춘다. |
| 표지·본문·필수 항목 | [body.ts](../../libs/journal/notes/body.ts) · [schema.ts](../../libs/journal/notes/schema.ts) | [read-note.ts](../../libs/journal/storage/read-note.ts)에서 로컬 저장, 린트, PR 입력을 검사한다. |
| 퀴즈 자동 분류 | [quiz.ts](../../libs/journal/notes/quiz.ts) | PR, 병합, 화면이 같은 규칙을 사용한다. 과거 형식도 읽는다. |
| 분야 이름·분류 범위 | [categories.yml](../../content/categories.yml) | [taxonomy.ts](../../libs/journal/notes/taxonomy.ts)로 설정을 읽는다. 퀴즈 전용 키는 모델의 선택지에서 제외한다. |
| 첫 리뷰의 말투·근거·질문 | [study-review.md](../study-review.md) | [Gemini 요청](../../apps/reviewer/adapters/gemini/review.ts)에서 읽는 실제 지침이다. |
| 리뷰어 이름·항목 순서·제목 | [fields.ts](../../libs/journal/reviews/fields.ts) | [응답 규격](../../apps/reviewer/domain/report/response.ts), [PR 댓글](../../apps/reviewer/domain/report/comment.ts), [게시 본문](../../apps/reviewer/domain/report/markdown.ts)이 공유한다. |
| 주제 개수·이름·라벨 | [maxTopics](../../libs/journal/notes/schema.ts) · [이름 검증](../../apps/reviewer/domain/report/response.ts) · [라벨 규칙](../../apps/reviewer/domain/report/labels.ts) | 기존 표기를 재사용하고 PR 전체에서 중복을 제거한다. |
| 후속 답변 지침·라벨 접두사·색상 | [conventions.ts](../../apps/reviewer/config/conventions.ts) | 첫 리뷰와 후속 대화의 지침은 따로 관리한다. |
| 모델·재시도·제한 시간 | [models.ts](../../apps/reviewer/config/models.ts) | [client.ts](../../apps/reviewer/adapters/gemini/client.ts)가 요청한다. 첫 모델은 Actions 변수 `GEMINI_MODEL`로 변경할 수 있다. |
| 대화 명령·종료·저장 | [parse.ts](../../apps/reviewer/domain/conversation/parse.ts) → [next.ts](../../apps/reviewer/domain/conversation/next.ts) → [history.ts](../../apps/reviewer/domain/conversation/history.ts) | 명령어를 바꾸면 [댓글 트리거](../../.github/workflows/review-conversation.yml)와 PR 안내도 변경한다. 기존 댓글의 숨은 표식은 보존한다. |
| 사이트 주소와 새 프로젝트 구성 | [repository.json](../../libs/journal/config/repository.json) · [starter.ts](../../libs/journal/cli/starter.ts) | 저장소 주소를 바꾸면 `pnpm index:notes`를 실행한다. 새 최상위 폴더를 만들면 복사 목록도 확인한다. |
| 화면·검색·스타일 | [뷰어 안내](../viewer.md) | [페이지](../../apps/web/src/pages)에서 화면을 조합하고 [기능 폴더](../../apps/web/src/features)에 전용 UI와 동작을 둔다. |

### 리뷰 항목을 추가하는 예

1. `fields.ts`의 `reviewFields`에 표시 순서대로 키와 한국어 제목을 넣는다. 예를 들어 `experiment`에 “다음 실험”을 지정한다.
2. `study-review.md`의 표에 같은 키와 모델이 따라야 할 기준을 쓴다. 예시도 함께 갱신한다.
3. `pnpm check`로 글 규격과 타입, 빌드를 확인한다.
4. 대상 브랜치에 반영한 뒤 새 글의 PR 댓글과 병합 후 게시된 리뷰에 같은 항목이 표시되는지 확인한다. 기존 `review.md`의 첫 리포트는 보존된다.

## 실행 경계

```text
apps/web/src/
  pages/        URL과 페이지 조합
  components/   여러 화면이 함께 쓰는 UI
  features/     records 목록과 달력, growth 분야별 현황, reader 상세와 대화
  content/      글과 리뷰 로딩, Markdown 변환, 첨부 경로 해석
  editor/       Write.astro 화면, client 브라우저 동작, server 로컬 파일 처리
  styles/       테마와 공통 스타일
apps/reviewer/
  config/       모델과 표시 규칙
  domain/       입력만으로 판단하는 분류, 댓글, 대화 규칙
  adapters/     Git, GitHub CLI, Gemini 통신
  workflows/    첫 리뷰, 후속 대화, 병합 게시 순서
libs/journal/
  notes/        날짜, 경로, 원문 규격, 퀴즈와 목차
  reviews/      리뷰 필드, 대화 형식, Markdown 직렬화
  config/       분야 목록과 사이트 주소
  storage/      파일 조회와 글 번호 예약
  cli/          터미널 명령 진입점
```

[데이터 흐름도](journal.mmd)

글 원본은 작성자가 관리한다. GitHub Actions가 게시용 리뷰와 README 목차를 관리한다. 모델의 응답은 검증을 거쳐 PR 댓글에 기록되고, 병합할 때 원문 해시가 일치하면 재사용된다. `/마무리`가 있는 경우에만 대화를 합친다. 정적 빌드는 모든 글을 읽으며 검색은 브라우저에서 렌더링된 목록을 필터링한다.

## 개발 규칙과 검증

- 도메인 함수는 입력값으로 결과를 계산한다. 현재 시각, 파일, 네트워크, DOM은 호출부에서 다룬다. 웹과 리뷰 앱은 서로를 가져오지 않고 `@til/journal`의 공개 경로를 사용한다.
- 한 파일에는 하나의 역할을 둔다. 함수가 입력 검증과 저장, 화면 갱신을 함께 맡기 시작하면 책임에 따라 나눈다. 이름은 입력과 결과를 짐작할 수 있게 짓는다.
- 한국어 TSDoc에 함수의 목적과 보존 조건을 쓴다. `// #region 제목`과 `// #endregion`으로 관련 선언을 묶는다. CSS는 블록 주석을 사용한다.
- `pnpm format`으로 코드를 정리한다. `pnpm check`는 글 규격 검사, TypeScript·Astro 검사, 정적 빌드를 순서대로 수행한다. 개별 검사는 `pnpm lint:notes`, `pnpm typecheck`, `pnpm build`로 실행한다.
- 로컬 편집기 변경은 `pnpm dev`에서 초안 복원과 사진 첨부, 미리보기, 저장 충돌을 확인한다. 배포 결과에는 쓰기 경로가 없어야 한다.
