# 공부 일지 뷰어

Node.js 24에서 `pnpm install --frozen-lockfile` 후 `pnpm dev`로 시작한다. 터미널의 Local 주소에서 **글쓰기**를 연다. [처음 설정과 에이전트 요청 예시](../가이드.md)를 참고한다. 배포와 같은 정적 파일은 `pnpm build`로 만들고 `pnpm preview`로 확인한다.

워크스페이스에서 `apps/web`은 읽기 화면과 로컬 편집기, `apps/reviewer`는 PR 댓글과 병합 처리를 담당한다. 두 앱은 `libs/journal`의 글 규격을 공유한다. 글별 `content/posts/YYYY-MM-DD/NN/` 폴더에 작성자의 `title.md`, 병합 후 생성되는 `review.md`, 첨부 이미지용 `assets/`를 모은다. 첫 글이나 사진을 저장하면 편집기가 해당 폴더를 만든다.

| 바꾸려는 것 | 위치 |
| --- | --- |
| 공부 글과 첫 이미지 | `content/posts/YYYY-MM-DD/NN/title.md`, 같은 폴더의 `assets/` · [글 작성 규격](writing.md) |
| 분야 이름과 설명 | `content/categories.yml` |
| 기록 목록, 학습 현황, 글 상세 | `apps/web/src/pages/index.astro`, `growth.astro`, `notes/[...id].astro` |
| 로컬 글쓰기와 이미지 드롭 | `apps/web/src/editor/` |
| 공통 레이아웃, 요약, 분야 표시 | `apps/web/src/components/` |
| 목록·검색·달력, 학습 현황, 글 목차·리뷰 | `apps/web/src/features/records/`, `growth/`, `reader/` |
| 글 정렬, 분야 집계, 리뷰 결합 | `apps/web/src/content/notes.ts` |
| Markdown 이미지, 표지와 미리보기 위치 | `apps/web/src/content/markdown.ts`, `paths.ts` |
| 색·간격·공통 UI | `apps/web/src/styles/tokens.css`와 `site.css`에서 불러오는 스타일 |
| 리뷰어 이름, 항목 순서와 모델 | [코드 구조와 변경 안내](architecture/ARCHITECTURE.md) |

반복되는 배치와 스크린 리더용 텍스트는 Tailwind 유틸리티를 사용한다. 색상·반경·기본 여백은 CSS 변수로 관리한다. 화면에만 쓰는 선택자와 반응형 규칙은 해당 기능 폴더에 둔다. 편집기는 `editor/client/`에서 입력과 미리보기를, `editor/server/`에서 저장과 첨부를 담당하며 요청 형식은 `editor/contract.ts`에서 공유한다.

개발 중에는 상단 YAML 규격을 채우기 전인 초안을 목록에서 제외한다. 글쓰기 화면에서는 날짜와 번호로 다시 열 수 있다. 게시 전 `pnpm lint:notes`로 누락된 항목을 확인한다.

페이지는 빌드 때 글과 리뷰를 읽는다. 같은 글에 분야가 두 개면 각 분야 목록에 한 번씩 표시하고 전체 글 수는 한 번만 센다. 브라우저는 완성된 HTML과 해당 화면의 조작에 필요한 스크립트를 받는다.

## GitHub Pages

저장소의 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택한다. `main`의 뷰어나 글이 바뀌면 `pages.yml`이 `apps/web/dist/`를 배포한다. 같은 워크플로에서 병합한 글의 리뷰와 README 목차를 한 커밋에 저장한 뒤 그 상태를 한 번 배포한다. 수동 배포는 Actions의 **공부 일지 Pages 배포 → Run workflow**에서 실행한다.

저장소와 Pages 주소는 `libs/journal/config/repository.json`에서 읽는다. `pnpm index:notes`로 README 링크도 갱신한다. 글 주소는 `notes/YYYY-MM-DD/NN/`이다. 예전에 날짜 폴더 바로 아래에 작성한 글은 기존 주소인 `notes/YYYY-MM-DD/`에서 열린다.
