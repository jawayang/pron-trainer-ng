import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Analysis } from '../core/analyze';

/**
 * 一個單字。難度用 class 表示而不是 inline style，這樣配色留在 CSS 裡，
 * 之後要換主題或做高對比模式都不用動元件。
 */
@Component({
  selector: 'app-word-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="chip"
      [class.lv1]="analysis().lv === 1"
      [class.lv2]="analysis().lv === 2"
      [class.oov]="analysis().oov"
      [class.marked]="marked()"
      [attr.aria-pressed]="marked()"
      [attr.title]="hint()"
      (click)="picked.emit(word())"
    >{{ word() }}</button>
  `,
  styles: `
    .chip {
      font: inherit; background: none; border: 0; padding: 0 1px;
      border-bottom: 2px solid transparent; cursor: pointer; color: inherit;
      border-radius: 2px;
    }
    .chip:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .lv1 { border-bottom-color: #d9a200; }
    .lv2 { border-bottom-color: #d14343; }
    .oov { color: #8a8a8a; }
    .marked { background: #fff2a8; }
  `,
})
export class WordChip {
  readonly word = input.required<string>();
  readonly analysis = input.required<Analysis>();
  readonly marked = input(false);

  readonly picked = output<string>();

  readonly hint = computed(() => {
    const a = this.analysis();
    if (a.oov) return '字典查不到';
    return a.issues.length ? `${a.issues.length} 個難點` : '';
  });
}
