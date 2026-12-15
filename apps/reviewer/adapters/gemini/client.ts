import { appendFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { attempts, budgetMs, requestTimeoutMs } from '../../config/models.ts';

// #region Gemini 전송과 시간 제한
type Candidate = { finishReason: string; content: { parts: { thought?: boolean; text: string }[] } };
type Payload = {
  candidates?: Candidate[];
  error?: { status?: string; details?: { '@type': string; reason: string }[] };
};

/** 요청 본문이 로그에 섞이지 않도록 HTTP 상태와 규격에 맞는 오류 코드만 남긴다. */
function failureCode(status: number, payload: Payload | null) {
  const reason = payload?.error?.details?.find(
    (detail) => detail['@type'] === 'type.googleapis.com/google.rpc.ErrorInfo',
  )?.reason;
  const codes = [payload?.error?.status, reason].filter(
    (code) => typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,79}$/.test(code),
  );
  return ['HTTP ' + status, ...codes].join(' · ');
}

/** 한 번 요청하고 일시적 과부하와 시간 초과만 재시도 대상으로 돌려준다. */
async function request(model: string, options: RequestInit, timeout: number) {
  const url =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) +
    ':generateContent';
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
    if (response.ok) return { payload: (await response.json()) as Payload };
    const failure = failureCode(response.status, await response.json().catch(() => null));
    if (response.status !== 503) throw Error('Gemini ' + failure);
    return { failure };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== 'TimeoutError') throw error;
    return { failure: Math.ceil(timeout / 1000) + '초 응답 시간 초과' };
  }
}

// #endregion

// #region 재시도와 전체 시간 예산

/** Actions의 작업 시간이 끝나기 전에 지정된 순서로 모델을 재시도한다. */
async function fetchGemini(options: RequestInit) {
  const deadline = Date.now() + budgetMs;
  for (const [index, { name, waitMs }] of attempts.entries()) {
    if (waitMs) await delay(waitMs);
    const timeout = Math.min(requestTimeoutMs, deadline - Date.now());
    if (timeout <= 0) throw Error('Gemini 재시도 시간 소진');
    const attempt = 'Gemini ' + name + ' · 시도 ' + (index + 1) + '/' + attempts.length;
    console.info(attempt);
    const result = await request(name, options, timeout);
    if (result.payload) return result.payload;
    const next = attempts[index + 1];
    const message = attempt + ' · ' + result.failure;
    if (!next || Date.now() + next.waitMs >= deadline) {
      if (process.env.GITHUB_STEP_SUMMARY)
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + ' · 응답 생성 실패\n');
      throw Error(message);
    }
    console.warn(message + ' · ' + next.waitMs / 1000 + '초 뒤 ' + next.name + ' 요청');
  }
  throw Error('Gemini 요청 계획이 비었습니다.');
}

// #endregion

// #region 구조화된 응답 생성

/** 요청한 필드가 모두 필수인 JSON 응답을 받고 완료된 후보의 본문만 해석한다. */
export async function generate(
  instructions: string,
  input: object,
  fields: object,
): Promise<Record<string, unknown>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Error('GEMINI_API_KEY를 저장소 Actions secret에 등록해 주세요.');
  const payload = await fetchGemini({
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: 'object',
          properties: fields,
          required: Object.keys(fields),
        },
      },
    }),
  });
  const candidate = payload.candidates?.[0];
  if (candidate?.finishReason !== 'STOP') throw Error('Gemini 응답이 완료되지 않았습니다.');
  return JSON.parse(
    candidate.content.parts
      .filter((part) => !part.thought)
      .map((part) => part.text)
      .join(''),
  );
}
// #endregion
