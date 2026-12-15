import type { Responses, Requests } from '../contract';
import { editor, day, post } from './controls';

// #region 로컬 편집기 요청

/** 현재 날짜와 글 번호를 포함해 편집기 요청을 보내고 동작별 응답을 돌려준다. */
export async function api<K extends keyof Responses>(
  action: K,
  ...args: Requests[K]
): Promise<Responses[K]> {
  const [body] = args;
  const binary = body instanceof File;
  const url = new URL(editor.dataset.api!, location.href);
  url.search = new URLSearchParams({ action, day: day.value, number: post.value }).toString();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'x-til-editor': '1',
      'content-type': binary ? 'application/octet-stream' : 'application/json',
    },
    body: binary ? body : JSON.stringify(body || {}),
  });
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('로컬 서버에 연결할 수 없어요.');
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
// #endregion
