import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { categories } from '@til/journal/notes';
import { quizFormat } from '@til/journal/quiz';

const technicalCategories = Object.fromEntries(Object.entries(categories).filter(([key]) => key !== quizFormat));

const flashLite = 'gemini-3.1-flash-lite';
const model = process.env.GEMINI_MODEL || flashLite;
const guide = readFileSync(new URL('../../docs/study-review.md', import.meta.url), 'utf8');
const conversationGuide = '학습 대화에서 작성자의 발언에 한국어로 직접 답한다. 글과 앞선 대화에서 근거를 짚고 필요할 때만 점검 질문을 하나 덧붙인다. 작성자의 발언이나 실험 결과를 만들어내지 않는다.';
const text = { type: 'string' };
const timeoutMs = 300_000;
const fallback = model === flashLite ? 'gemini-3.8-flash' : flashLite;
const attempts = [
  { name: model, waitMs: 0 },
  { name: model, waitMs: 10_000 },
  { name: fallback, waitMs: 30_000 },
  { name: model, waitMs: 60_000 },
];

export function signature(body) {
  return createHash('sha256').update([model, guide, JSON.stringify(technicalCategories), body].join('\0')).digest('hex');
}

async function fetchGemini(options) {
  // Leave time in the 15-minute review job for setup and posting the result.
  const deadline = Date.now() + 12 * 60_000;
  for (const [index, { name: attemptModel, waitMs }] of attempts.entries()) {
    if (waitMs) await new Promise(resolve => setTimeout(resolve, waitMs));
    const requestTimeout = Math.min(timeoutMs, deadline - Date.now());
    if (requestTimeout <= 0) throw Error('Gemini 재시도 시간 소진');
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(attemptModel) + ':generateContent';
    const attempt = index + 1;
    console.info(`Gemini ${attemptModel} · 시도 ${attempt}/${attempts.length}`);
    let failure;
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(requestTimeout) });
      if (response.ok) return await response.json();
      const payload = await response.json().catch(() => null);
      const error = payload?.error;
      const details = Array.isArray(error?.details) ? error.details : [];
      const reason = details.find(detail => detail?.['@type'] === 'type.googleapis.com/google.rpc.ErrorInfo')?.reason;
      // Log service error codes only. Free-form messages can include request data.
      const codes = [error?.status, reason].filter(code => typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,79}$/.test(code));
      failure = ['HTTP ' + response.status, ...codes].join(' · ');
      if (response.status !== 503) throw Error('Gemini ' + failure);
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
      failure = `${Math.ceil(requestTimeout / 1000)}초 응답 시간 초과`;
    }

    const message = `Gemini ${attemptModel} · ${failure} · 시도 ${attempt}/${attempts.length}`;
    const next = attempts[index + 1];
    if (!next || Date.now() + next.waitMs >= deadline) {
      if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + ' · 응답 생성 실패\n');
      throw Error(message);
    }
    console.warn(`${message} · ${next.waitMs / 1000}초 뒤 ${next.name} 요청`);
  }
}

async function generate(instructions, input, fields) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Error('GEMINI_API_KEY를 저장소 Actions secret에 등록해 주세요.');
  const payload = await fetchGemini({
    method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: {
        type: 'object', properties: fields, required: Object.keys(fields),
      } },
    }),
  });
  const candidate = payload.candidates?.[0];
  if (candidate?.finishReason !== 'STOP') throw Error('Gemini 응답이 완료되지 않았습니다.');
  return JSON.parse(candidate.content.parts.filter(part => !part.thought).map(part => part.text).join(''));
}

export async function reviewNote(note, existing_tags) {
  const allowed = Object.keys(technicalCategories);
  const review = await generate(guide + '\n분야 목록\n' + JSON.stringify(technicalCategories), { note, existing_tags }, {
    categories: { type: 'array', items: { type: 'string', enum: allowed } },
    tags: { type: 'array', items: text, maxItems: 3 }, understood: text, follow_up: text, question: text,
  });
  for (const key of ['understood', 'follow_up', 'question']) {
    if (typeof review[key] !== 'string' || !review[key].trim()) throw Error('Gemini 리뷰 항목 누락 · ' + key);
  }
  review.categories = [...new Set(review.categories)].filter(area => allowed.includes(area));
  const tags = review.tags.map(tag => tag.trim()).filter(tag => /^[\p{L}\p{N}][\p{L}\p{N} .#+_-]{0,29}$/u.test(tag));
  return { ...review, tags: [...new Set(tags)].slice(0, 3), input: signature(note) };
}

export async function replyToNote(note, report, history, message) {
  const { reply } = await generate(conversationGuide, { note, report, history, message }, { reply: text });
  if (typeof reply !== 'string' || !reply.trim()) throw Error('Gemini 답변이 비었습니다.');
  return reply.trim();
}
