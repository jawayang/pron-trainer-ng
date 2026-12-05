/**
 * 一個 Worker 同時提供兩件事：
 *   GET  /*     → Angular build 出來的靜態檔（加上安全標頭）
 *   POST /tts   → Azure 語音合成的代理
 *
 * 頁面和 API 同網域，沒有跨來源請求，所以完全不需要開 CORS。
 */

const VOICE_OK = /^[a-z]{2}-[A-Z]{2}-[A-Za-z]+Neural$/;
const MAX_TEXT = 400;
const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

/**
 * script-src 只允許 'self'：就算有 XSS 缺口，注入的腳本也跑不起來。
 * style-src 要放 'unsafe-inline'，因為 Angular 的元件樣式是執行期插入的 <style>。
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  // Azure 回來的音檔是用 blob: 網址播放
  "media-src 'self' blob:",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join('; ');

const SECURITY_HEADERS = {
  'content-security-policy': CSP,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/tts') return handleTTS(request, env, url);

    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
    return out;
  },
};

async function handleTTS(request, env, url) {
  if (request.method !== 'POST') return json({ error: 'use POST' }, 405);

  // 瀏覽器用 ?t=...（設定欄填一個網址就好）；CI 用 x-token 標頭，避免進 log
  if (env.TOKEN) {
    const given = request.headers.get('x-token') ?? url.searchParams.get('t');
    if (given !== env.TOKEN) return json({ error: 'bad token' }, 403);
  }
  if (!env.AZURE_KEY || !env.AZURE_REGION) {
    return json({ error: 'AZURE_KEY / AZURE_REGION 沒設定' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'body 不是 JSON' }, 400);
  }

  const text = String(body?.text ?? '').trim().slice(0, MAX_TEXT);
  if (!text) return json({ error: 'text 是空的' }, 400);

  const res = await fetch(
    `https://${env.AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': env.AZURE_KEY,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': OUTPUT_FORMAT,
        'User-Agent': 'pron-trainer-ng',
      },
      body: buildSSML({
        text,
        ipa: body.ipa ? String(body.ipa).slice(0, 200) : null,
        voice: body.voice,
        rate: Math.min(2, Math.max(0.5, Number(body.rate) || 1)),
      }),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    return json({ error: res.status, detail: detail.slice(0, 400) }, res.status);
  }
  return new Response(res.body, {
    headers: { 'content-type': 'audio/mpeg', 'x-content-type-options': 'nosniff' },
  });
}

/** 刻意壓成一行：Azure 會把標籤之間的空白也算進計費字元 */
export function buildSSML({ text, ipa, voice, rate = 1 }) {
  // 聲音名稱直接進屬性值，所以用白名單驗過才用
  const safeVoice = VOICE_OK.test(voice || '') ? voice : 'en-US-AvaNeural';
  const inner = ipa ? `<phoneme alphabet="ipa" ph="${esc(ipa)}">${esc(text)}</phoneme>` : esc(text);
  const pct = Math.round((rate - 1) * 100);
  const wrapped = pct === 0 ? inner : `<prosody rate="${pct > 0 ? '+' : ''}${pct}%">${inner}</prosody>`;
  return (
    '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">' +
    `<voice name="${safeVoice}">${wrapped}</voice></speak>`
  );
}

const esc = (s) =>
  String(s).replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c],
  );

const json = (o, status) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { 'content-type': 'application/json', 'x-content-type-options': 'nosniff' },
  });
