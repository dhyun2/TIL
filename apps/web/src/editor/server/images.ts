import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fail, hash } from './files';

// #region 사진 검증과 보관

/** 파일 선두 바이트로 허용된 이미지 형식만 구분한다. */
function extension(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
    return 'webp';
  if (/^GIF8[79]a$/.test(bytes.toString('ascii', 0, 6))) return 'gif';
}

/** 크기와 형식을 검증한 뒤 같은 사진은 기존 파일을 재사용한다. */
export async function upload(request: Request, folder: string) {
  const max = 10 * 1024 * 1024;
  if (Number(request.headers.get('content-length')) > max)
    return fail('이미지는 10MB까지 올릴 수 있어요.', 413);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > max) return fail('이미지는 10MB까지 올릴 수 있어요.', 413);
  const ext = extension(bytes);
  if (!ext) return fail('PNG, JPEG, WebP, GIF 파일을 선택해 주세요.');
  const dir = resolve(folder, 'assets');
  mkdirSync(dir, { recursive: true });
  const name = hash(bytes).slice(0, 24) + '.' + ext;
  const image = resolve(dir, name);
  if (!existsSync(image)) writeFileSync(image, bytes, { flag: 'wx' });
  return Response.json({ path: './assets/' + name });
}
// #endregion
