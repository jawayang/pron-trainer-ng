import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ipaString } from '../core/phonology';
import { DictService } from '../services/dict.service';
import { MarkedStore } from '../services/marked.store';

@Component({
  selector: 'app-marked-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>不熟清單 <span class="fw400">{{ store.count() || '' }}</span></h2>
    @if (!store.count()) {
      <p class="empty">點字之後按「標記不熟」，會累積在這裡（存在這台瀏覽器）。</p>
    } @else {
      <ul>
        @for (w of store.list(); track w) {
          <li>
            <button type="button" class="link" title="點一下從清單移除" (click)="picked(w)">{{ w }}</button>
            <span class="src">{{ ipa(w) }}</span>
          </li>
        }
      </ul>
    }
    <div class="row">
      <button type="button" class="btn" (click)="copy()" [disabled]="!store.count()">複製</button>
      <button type="button" class="btn" (click)="csv()" [disabled]="!store.count()">下載 CSV</button>
      <button type="button" class="btn" (click)="store.clear()" [disabled]="!store.count()">全部清除</button>
    </div>
    @if (note) { <p class="src">{{ note }}</p> }
  `,
  styles: `
    .src { margin-left: .5em; }
    .fw400 { font-weight: 400; color: var(--muted); }
    ul { list-style: none; margin: 0; padding: 0; }
    li { padding: .3rem 0; border-bottom: 1px solid var(--border); }
    .link { font: inherit; background: none; border: 0; padding: 0; cursor: pointer; color: var(--accent); }
    .link:hover { text-decoration: line-through; }
    .row { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .75rem; }
  `,
})
export class MarkedList {
  protected readonly store = inject(MarkedStore);
  private readonly dict = inject(DictService);

  protected note = '';

  protected ipa(word: string): string {
    const e = this.dict.lookup(word);
    return e ? ipaString(e.phones) : '';
  }

  protected picked(word: string): void {
    this.store.toggle(word);
  }

  protected async copy(): Promise<void> {
    const text = this.store.list().join('\n');
    try {
      await navigator.clipboard.writeText(text);
      this.note = '已複製';
    } catch {
      // 權限被拒或不是安全來源：clipboard API 不保證可用
      this.note = '瀏覽器不允許複製，請手動選取';
    }
  }

  /** BOM 是為了 Excel 開中文不亂碼 —— 這個清單的用途就是丟進 Excel 或 Anki */
  protected csv(): void {
    const rows = [['word', 'ipa'], ...this.store.list().map((w) => [w, this.ipa(w)])];
    const body = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pron-marked.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
