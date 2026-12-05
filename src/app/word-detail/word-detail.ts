import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { Analysis } from '../core/analyze';
import { TAGS, frequencyNote } from '../core/dictionary';
import { ipaString, syllabify, toIPA } from '../core/phonology';
import { DictService } from '../services/dict.service';
import { SpeechService } from '../services/speech.service';

@Component({
  selector: 'app-word-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let a = analysis();
    @if (!a) {
      <p class="empty">點任何一個字看詳細資訊。</p>
    } @else {
      <h2>{{ word() }}</h2>

      @if (a.oov) {
        <p class="empty">CMUdict 查不到這個字（人名、產品名或縮寫），仍可點下面的按鈕聽合成音。</p>
      } @else {
        <p class="ipa">{{ ipa() }}</p>
        <p class="src">{{ syllables() }}</p>
      }

      <div class="row">
        <button type="button" class="btn primary" (click)="say(1)">聽發音</button>
        <button type="button" class="btn" (click)="say(0.6)">慢速</button>
        @if (sentence(); as s) {
          <button type="button" class="btn" (click)="sayText(s)">唸整句</button>
        }
      </div>
      @if (speech.lastSource(); as src) {
        <p class="src">來源：{{ src === 'azure' ? 'Azure（音素由 CMUdict 指定）' : '瀏覽器內建合成音' }}</p>
      }

      @if (a.issues.length) {
        <h3>難點</h3>
        <ul class="issues">
          @for (i of a.issues; track $index) {
            <li [class.lv2]="i.lv === 2" [innerHTML]="i.html"></li>
          }
        </ul>
      }

      @if (a.entry && a.entry.variants.length > 1) {
        <h3>其他唸法</h3>
        <ul class="src">
          @for (v of a.entry.variants.slice(1); track v) {
            <li>{{ v }}</li>
          }
        </ul>
      }

      @if (definition(); as d) {
        <h3>字義</h3>
        @if (d.via) { <p class="src">{{ d.via }} → {{ d.word }}</p> }
        <ul>@for (z of d.zh; track z) { <li>{{ z }}</li> }</ul>
        @if (d.tags.length) {
          <p class="src">{{ tagLabels(d.tags) }}</p>
        }
        @if (frequency(d.frq); as f) { <p class="src">{{ f }}</p> }
      }
    }
  `,
  styles: `
    h2 { font-size: 1.5rem; margin: 0; }
    .ipa { font-size: 1.7rem; color: var(--accent); margin: .1em 0; }
    ul { margin: 0; padding-left: 1.2rem; }
    .issues { list-style: none; padding: 0; }
    .issues li {
      background: var(--warn-soft); border-left: 3px solid var(--warn);
      border-radius: 6px; padding: .45rem .7rem; margin-bottom: .4rem; font-size: .9rem;
    }
    .issues li.lv2 { background: var(--hard-soft); border-left-color: var(--hard); }
    .row { display: flex; gap: .5rem; flex-wrap: wrap; margin: .6em 0; }
  `,
})
export class WordDetail {
  private readonly dict = inject(DictService);
  protected readonly speech = inject(SpeechService);

  readonly word = input<string | null>(null);
  readonly analysis = input<Analysis | null>(null);
  /** 這個字在原文裡所屬的句子 */
  readonly sentence = input<string | null>(null);

  readonly ipa = computed(() => {
    const a = this.analysis();
    return a?.entry ? ipaString(a.entry.phones) : '';
  });

  readonly syllables = computed(() => {
    const a = this.analysis();
    if (!a?.entry) return '';
    const syls = syllabify(a.entry.phones);
    return `${syls.length} 音節 · ${syls.map((s) => s.map(toIPA).join('')).join(' · ')}`;
  });

  readonly definition = computed(() => {
    const w = this.word();
    return w ? this.dict.define(w) : null;
  });

  protected frequency = frequencyNote;

  protected tagLabels(tags: string[]): string {
    return tags.map((t) => TAGS[t] ?? t).join('、');
  }

  protected say(rate: number): void {
    const w = this.word();
    if (w) void this.speech.say(w, this.ipa() || null, rate);
  }

  protected sayText(text: string): void {
    void this.speech.say(text, null, 1);
  }
}
