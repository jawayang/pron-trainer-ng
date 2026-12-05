import { DOCUMENT, DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'pron-theme';

/**
 * 沒選過就跟著系統走（不寫任何屬性，交給 CSS 的 color-scheme）；
 * 按過切換之後，把選擇寫到 <html data-theme> 與 localStorage。
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly query = window.matchMedia('(prefers-color-scheme: dark)');

  private readonly chosen = signal<Theme | null>(read());
  private readonly systemDark = signal(this.query.matches);

  /** 目前實際顯示的主題 */
  readonly theme = computed<Theme>(() => this.chosen() ?? (this.systemDark() ? 'dark' : 'light'));

  constructor() {
    const onChange = (e: MediaQueryListEvent) => this.systemDark.set(e.matches);
    this.query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.query.removeEventListener('change', onChange));
    this.apply(this.chosen());
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.chosen.set(next);
    this.apply(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // 無痕模式或配額滿了：這次仍然切換，只是不會記住
    }
  }

  private apply(theme: Theme | null): void {
    if (theme) this.root.setAttribute('data-theme', theme);
    else this.root.removeAttribute('data-theme');
  }
}

function read(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}
