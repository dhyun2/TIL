import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { pages } from '../config/site.ts';
import { postIdOf } from '../notes/post-id.ts';
import { renderReadme } from '../notes/readme.ts';
import { readNote } from '../storage/read-note.ts';

// #region 공부 기록 목차 갱신
const paths = globSync(['content/posts/*/title.md', 'content/posts/*/*/title.md'])
  .filter(postIdOf)
  .sort((a, b) => postIdOf(b)!.localeCompare(postIdOf(a)!, 'en', { numeric: true }));
const entries = paths.map((path) => {
  const { meta } = readNote(path, readFileSync(path, 'utf8'));
  const postId = postIdOf(path)!;
  const [day] = postId.split('/');
  const title = meta.title
    .replace(/[&<>"'\[\]]/g, (char) => '&#' + char.charCodeAt(0) + ';')
    .replaceAll('\n', ' ');
  return '- ' + day + ' · [' + title + '](' + pages + '/notes/' + postId + '/)';
});
const original = readFileSync('README.md', 'utf8');
const updated = renderReadme(original, pages, entries);
if (original !== updated) writeFileSync('README.md', updated);
// #endregion
