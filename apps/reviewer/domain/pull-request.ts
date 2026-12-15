// #region GitHub 이벤트와 PR 작업 계약

/** 댓글 소유자와 자동화 계정을 구별할 때 쓰는 GitHub 계정이다. */
export interface User {
  id: number;
  login: string;
}

/** 작성자 확인과 병합 시각 비교에 필요한 PR 댓글이다. */
export interface Comment {
  id: number;
  body: string;
  user: User;
  created_at: string;
}

/** 리뷰 대상 원문을 읽을 저장소와 커밋 쌍이다. */
export interface Head {
  sha: string;
  repo: { full_name: string };
}

/** 이름 변경과 삭제를 포함하는 PR의 변경 파일이다. */
export interface Change {
  status: string;
  filename: string;
  previous_filename?: string;
  sha: string;
}

/** 실행 중인 리뷰가 여전히 최신인지 확인할 PR 정보다. */
export interface Pull {
  number: number;
  head: Head;
  state: string;
  base: { ref: string };
  changed_files: number;
}

/** 리뷰를 보존할 기준 시각과 병합 커밋이 정해진 PR이다. */
export interface MergedPull extends Pull {
  merged_at: string;
  merge_commit_sha: string;
}

/** 학습 대화 소유자와 GitHub API 경로의 기준이다. */
export interface Repository {
  owner: { id: number };
  full_name: string;
}

/** 첫 리뷰를 생성할 때 사용하는 PR 이벤트다. */
export interface ReviewEvent {
  repository: Repository;
  pull_request: Pull;
}

/** 후속 대화를 시작하는 이슈 댓글 이벤트다. */
export interface ReplyEvent {
  repository: Pick<Repository, 'owner'>;
  issue: { number: number; pull_request?: unknown };
  comment: Comment;
}

/** 배포할 커밋 범위를 식별하는 푸시 이벤트다. */
export interface PushEvent {
  repository: Repository;
  before: string;
  after: string;
}

/** 게시할 PR과 소유자 정보를 묶은 내부 이벤트다. */
export interface MergeEvent {
  repository: Repository;
  pull_request: MergedPull;
}

// #endregion

// #region 워크플로가 사용할 작업

/** 리뷰 흐름이 GitHub에서 읽거나 변경할 수 있는 작업의 범위다. */
export interface PullRequest {
  details(): Pull;
  files(): Change[];
  comments(): Comment[];
  repoLabels(): string[];
  issueLabels(): string[];
  comment(body: string): void;
  edit(id: number, body: string): void;
  remove(id: number): void;
  readBlob(head: Head, sha: string): string;
  syncLabels(desired: string[], existing: string[], current: string[]): void;
}
// #endregion
