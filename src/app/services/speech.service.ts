import { Injectable, signal } from '@angular/core';

import { azureSafe } from '../core/phonology';

export interface SpeechConfig {
  /** Cloudflare Worker 的 /tts 端點。空字串代表只用瀏覽器內建合成音 */
  worker: string;
  voice: string;
}

const CFG_KEY = 'pron-azure-v1';

export const VOICES: readonly { id: string; label: string }[] = [
  { id: 'en-US-AvaNeural', label: 'Ava（美・女）' },
  { id: 'en-US-AndrewNeural', label: 'Andrew（美・男）' },
  { id: 'en-US-EmmaNeural', label: 'Emma（美・女）' },
  { id: 'en-US-BrianNeural', label: 'Brian（美・男）' },
  { id: 'en-US-JennyNeural', label: 'Jenny（美・女）' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia（英・女）' },
  { id: 'en-GB-RyanNeural', label: 'Ryan（英・男）' },
];

/**
 * 發音播放。
 *
 * 預設走同網域的相對路徑 `/tts` —— 頁面和 TTS 由同一個 Worker 提供，
 * 沒有跨來源請求就沒有 CORS 也沒有 CSP 問題。Azure 的 key 只存在
 * Worker 的環境變數裡，不會經過這個頁面。
 *
 * 失敗一律退回瀏覽器內建的 Web Speech API：聽得到比聽得準重要。
 */
@Injectable({ providedIn: 'root' })
export class SpeechService {
  readonly config = signal<SpeechConfig>(this.read());
  /** 上一次播放實際用的來源，畫面要標示給使用者看 */
  readonly lastSource = signal<'azure' | 'browser' | null>(null);
  readonly lastError = signal<string | null>(null);

  private readonly cache = new Map<string, string>();
  private current: HTMLAudioElement | null = null;

  setConfig(patch: Partial<SpeechConfig>): void {
    const next = { ...this.config(), ...patch };
    this.config.set(next);
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(next));
    } catch { /* 隱私模式：這次有效，下次重設 */ }
  }

  async say(text: string, ipa: string | null = null, rate = 1): Promise<void> {
    this.lastError.set(null);
    // 送出前一定要驗音素：只要有一個 Azure 不認識的符號，它會拒絕整份
    // SSML 並回 400，而不是忽略那一個音 —— 結果是完全沒有聲音
    const phoneme = ipa && azureSafe(ipa) ? ipa : null;
    try {
      await this.azureSpeak(text, phoneme, rate);
      this.lastSource.set('azure');
    } catch (e) {
      this.lastError.set(e instanceof Error ? e.message : String(e));
      this.browserSpeak(text, rate);
      this.lastSource.set('browser');
    }
  }

  stop(): void {
    this.current?.pause();
    this.current = null;
    globalThis.speechSynthesis?.cancel();
  }

  private async azureSpeak(text: string, ipa: string | null, rate: number): Promise<void> {
    const { worker, voice } = this.config();
    if (!worker) throw new Error('no-worker');

    const ck = `${voice}|${rate}|${ipa ?? ''}|${text}`;
    let url = this.cache.get(ck);
    if (!url) {
      const r = await fetch(worker, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, ipa, voice, rate }),
      });
      if (!r.ok) {
        let detail = '';
        try {
          detail = ((await r.json()) as { detail?: string }).detail ?? '';
        } catch { /* 錯誤回應不是 JSON，狀態碼就夠了 */ }
        throw new Error(`${r.status}${detail ? ' · ' + detail.slice(0, 120) : ''}`);
      }
      url = URL.createObjectURL(await r.blob());
      this.cache.set(ck, url);
    }

    this.stop();
    this.current = new Audio(url);
    await this.current.play();
  }

  private browserSpeak(text: string, rate: number): void {
    const synth = globalThis.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.config().voice.startsWith('en-GB') ? 'en-GB' : 'en-US';
    u.rate = rate;
    synth.speak(u);
  }

  private read(): SpeechConfig {
    const fallback: SpeechConfig = { worker: '/tts', voice: 'en-US-AvaNeural' };
    try {
      const saved = localStorage.getItem(CFG_KEY);
      return saved ? { ...fallback, ...(JSON.parse(saved) as Partial<SpeechConfig>) } : fallback;
    } catch {
      return fallback;
    }
  }
}
