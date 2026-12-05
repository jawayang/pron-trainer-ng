import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of, shareReplay, tap, type Observable } from 'rxjs';

import { Entry, lookup, parseCmudict } from '../core/phonology';
import { Definition, Ecdict, define, parseEcdict } from '../core/dictionary';

export type DictStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * 兩份字典的載入與查詢。
 *
 * 載入不放在 constructor 裡，而是由畫面呼叫 `loadCmudict()` ——
 * 這樣 spec 可以先建好 TestBed、再決定什麼時候觸發請求，也不會有
 * 「服務一被注入就發請求」這種難測的副作用。
 *
 * CMUdict 開畫面就載（音標是主要功能）；ECDICT 8.7MB，等使用者
 * 真的點某個字要看中文解釋時才載，而且只載一次。
 */
@Injectable({ providedIn: 'root' })
export class DictService {
  private readonly http = inject(HttpClient);

  private readonly cmudict = signal<Record<string, string> | null>(null);
  private readonly ecdict = signal<Ecdict | null>(null);

  readonly status = signal<DictStatus>('idle');
  readonly cmudictSize = signal(0);
  readonly ecdictSize = signal(0);
  readonly ready = computed(() => this.status() === 'ready');

  /** 已經發出去的 ECDICT 請求，用來擋重複載入 */
  private ecdict$: Observable<Ecdict | null> | null = null;

  loadCmudict(url = 'cmudict.txt'): void {
    if (this.status() === 'loading' || this.status() === 'ready') return;
    this.status.set('loading');
    this.http.get(url, { responseType: 'text' }).subscribe({
      next: (text) => {
        const { dict, size } = parseCmudict(text);
        this.cmudict.set(dict);
        this.cmudictSize.set(size);
        this.status.set('ready');
      },
      error: () => this.status.set('error'),
    });
  }

  /** 查音標。字典還沒載好就回 null，畫面照樣能用（只是沒有標記） */
  lookup(word: string): Entry | null {
    const dict = this.cmudict();
    return dict ? lookup(dict, word) : null;
  }

  loadEcdict(url = 'ecdict.txt'): Observable<Ecdict | null> {
    this.ecdict$ ??= this.http.get(url, { responseType: 'text' }).pipe(
      map((text) => parseEcdict(text)),
      tap((db) => { this.ecdict.set(db); this.ecdictSize.set(db.size); }),
      catchError(() => of(null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.ecdict$;
  }

  /** 查中英解釋。還沒載過就順手觸發載入，載好之後畫面會自己更新 */
  define(word: string): Definition | null {
    if (!this.ecdict()) {
      this.loadEcdict().subscribe();
      return null;
    }
    return define(this.ecdict(), word);
  }
}
