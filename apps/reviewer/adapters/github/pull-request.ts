import { labelColors, labelPrefixes } from '../../config/conventions.ts';
import type { PullRequest } from '../../domain/pull-request.ts';
import { github } from './client.ts';

// #region PR 조회와 변경

/** 한 PR의 조회와 댓글·라벨 변경을 같은 저장소 경로에 묶는다. */
export function pullRequest(number: number, api = github): PullRequest {
  const repo = 'repos/' + process.env.GITHUB_REPOSITORY;
  const pull = repo + '/pulls/' + number;
  const issue = repo + '/issues/' + number;
  const list = <T>(path: string) => api<T[]>(path + '?per_page=100', { paginate: true });
  return {
    details: () => api(pull),
    files: () => list(pull + '/files'),
    comments: () => list(issue + '/comments'),
    repoLabels: () => list<{ name: string }>(repo + '/labels').map((label) => label.name),
    issueLabels: () => list<{ name: string }>(issue + '/labels').map((label) => label.name),
    comment: (body) => api(issue + '/comments', { method: 'POST', data: { body } }),
    edit: (id, body) => api(repo + '/issues/comments/' + id, { method: 'PATCH', data: { body } }),
    remove: (id) => api(repo + '/issues/comments/' + id, { method: 'DELETE' }),
    readBlob(head, sha) {
      const blob = api<{ content: string }>('repos/' + head.repo.full_name + '/git/blobs/' + sha);
      return Buffer.from(blob.content, 'base64').toString('utf8');
    },
    syncLabels(desired, existing, current) {
      for (const name of desired.filter((name) => !existing.includes(name))) {
        const color = name.startsWith(labelPrefixes.category) ? labelColors.category : labelColors.topic;
        try {
          api(repo + '/labels', { method: 'POST', data: { name, color } });
        } catch {
          // 동시에 다른 PR이 만든 라벨인지 확인한다.
          api(repo + '/labels/' + encodeURIComponent(name));
        }
      }
      if (desired.some((name) => !current.includes(name))) {
        api(issue + '/labels', { method: 'POST', data: { labels: desired } });
      }
      for (const name of current.filter((name) => !desired.includes(name))) {
        api(issue + '/labels/' + encodeURIComponent(name), { method: 'DELETE' });
      }
    },
  };
}
// #endregion
