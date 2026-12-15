import { isDraft, newQuiz, messageOf, type Draft } from '../contract';
import { api } from './api';
import { day, post, source, status, save, prefix, draftKey, selectionKey, busy } from './controls';
import { bindImages } from './images';
import { cancelPreview, preview } from './preview';

// #region 초안 복원과 저장
let revision: string | null = null;

/** 작성 중인 내용과 기준 리비전을 탭에 보관하고 미리보기를 예약한다. */
function changed() {
  sessionStorage.setItem(draftKey(), JSON.stringify({ source: source.value, revision }));
  status.textContent = '저장 전 변경사항이 있어요.';
  preview();
}

// #endregion

// #region 세션 복원과 목록 조회

/** 선택한 글과 임시 초안을 비교하고 저장 전 변경이 있으면 복구한다. */
async function load() {
  busy(true);
  cancelPreview();
  try {
    const data = await api('load');
    const draft: Draft | null = JSON.parse(sessionStorage.getItem(draftKey()) ?? 'null');
    const local = draft && draft.source !== data.source ? draft : null;
    revision = local ? local.revision : data.revision;
    source.value = local ? local.source : data.source;
    source.setSelectionRange(0, 0);
    sessionStorage.setItem(prefix + 'day', day.value);
    sessionStorage.setItem(selectionKey(), post.value);
    status.textContent = local
      ? '작성 중인 초안을 복원했어요.'
      : data.revision
        ? '저장된 기록을 열었어요.'
        : '새 기록이에요.';
    busy(false);
    preview();
  } catch (err) {
    day.disabled = post.disabled = false;
    status.textContent = messageOf(err);
  }
}

/** 선택한 날의 글과 아직 저장하지 않은 초안을 선택지로 복원한다. */
async function listPosts() {
  busy(true);
  try {
    const { posts } = await api('list');
    // 이전 버전에서 날짜만으로 저장한 초안도 복원한다.
    if (sessionStorage.getItem(prefix + day.value) && !posts.some((item) => item.number === '')) {
      posts.push({ number: '', title: '작성 중' });
    }
    post.replaceChildren(
      ...posts.map(({ number, title }) => new Option((number ? number + ' · ' : '') + title, number)),
      new Option('새 글 쓰기', 'new'),
      new Option('새 Quiz 쓰기', newQuiz),
    );
    const selected = sessionStorage.getItem(selectionKey());
    if (selected !== null && [...post.options].some((option) => option.value === selected))
      post.value = selected;
    await load();
  } catch (err) {
    day.disabled = false;
    status.textContent = messageOf(err);
  }
}

// #endregion

// #region 글 번호 예약과 저장

/** 첫 저장이나 이미지 첨부 때만 번호를 확보하고 임시 초안을 옮긴다. */
async function reserveNewPost() {
  if (!isDraft(post.value)) return;
  const previous = draftKey();
  const { number } = await api('reserve');
  post.add(new Option(number + ' · 작성 중', number), 0);
  post.value = number;
  sessionStorage.setItem(selectionKey(), number);
  sessionStorage.setItem(draftKey(), JSON.stringify({ source: source.value, revision }));
  sessionStorage.removeItem(previous);
}

/** 저장이 끝나면 새 리비전으로 바꾸고 해당 글의 임시 초안만 비운다. */
async function saveCurrent() {
  busy(true);
  try {
    await reserveNewPost();
    const data = await api('save', { source: source.value, revision });
    revision = data.revision;
    post.selectedOptions[0].text = (post.value ? post.value + ' · ' : '') + data.title;
    sessionStorage.removeItem(draftKey());
    status.textContent = data.path + '에 저장했어요.';
  } catch (err) {
    status.textContent = messageOf(err);
  } finally {
    busy(false);
  }
}
save.onclick = saveCurrent;
bindImages(reserveNewPost, changed);
source.oninput = changed;
post.onchange = load;
day.onchange = listPosts;
listPosts();
// #endregion
