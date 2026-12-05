import { Injectable, computed, signal } from '@angular/core';

const KEY = 'pron-marked-v1';

/**
 * 「不熟清單」。localStorage 會在隱私模式或容量滿的時候丟例外，
 * 所以讀寫都包起來 —— 存不起來最多是下次重開要重標，不該讓畫面掛掉。
 */
@Injectable({ providedIn: 'root' })
export class MarkedStore {
  private readonly words = signal<ReadonlySet<string>>(this.read());

  readonly list = computed(() => [...this.words()].sort());
  readonly count = computed(() => this.words().size);

  has(word: string): boolean {
    return this.words().has(word.toLowerCase());
  }

  toggle(word: string): void {
    const key = word.toLowerCase();
    const next = new Set(this.words());
    next.has(key) ? next.delete(key) : next.add(key);
    this.words.set(next);
    this.write(next);
  }

  clear(): void {
    this.words.set(new Set());
    this.write(new Set());
  }

  private read(): ReadonlySet<string> {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed: unknown = JSON.parse(raw || '[]');
      return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  }

  private write(set: ReadonlySet<string>): void {
    try {
      localStorage.setItem(KEY, JSON.stringify([...set]));
    } catch { /* 容量滿或隱私模式：忽略 */ }
  }
}
