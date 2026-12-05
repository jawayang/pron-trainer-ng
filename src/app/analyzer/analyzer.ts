import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { Analysis, OOV, analyzeEntry } from '../core/analyze';
import { RULES, RuleId, RuleSet, defaultRules } from '../core/phonology';
import { sentenceAt } from '../core/sentence';
import { Token, tokenize } from '../core/tokenize';
import { DictService } from '../services/dict.service';
import { MarkedStore } from '../services/marked.store';
import { MarkedList } from '../marked-list/marked-list';
import { WordChip } from '../word-chip/word-chip';
import { WordDetail } from '../word-detail/word-detail';

const SAMPLE = 'Obsidian is a type of black volcanic glass. Because it breaks with a very sharp edge, '
  + 'early civilisations used it for tools and weapons. Months of weathering will cloud its surface, '
  + 'though the inner material keeps its depth.';

interface Shown {
  token: Token;
  analysis: Analysis;
  marked: boolean;
  visible: boolean;
}

@Component({
  selector: 'app-analyzer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WordChip, WordDetail, MarkedList],
  templateUrl: './analyzer.html',
  styleUrl: './analyzer.css',
})
export class Analyzer {
  private readonly dict = inject(DictService);
  private readonly marked = inject(MarkedStore);

  readonly draft = signal(SAMPLE);
  /** 按下「分析」才更新 —— 邊打邊重算整段文章沒有意義，也會卡 */
  readonly text = signal(SAMPLE);
  readonly rules = signal<RuleSet>(defaultRules());
  readonly onlyHard = signal(false);
  readonly onlyMarked = signal(false);
  readonly selected = signal<string | null>(null);

  protected readonly allRules = RULES;
  protected readonly status = this.dict.status;
  protected readonly cmudictSize = this.dict.cmudictSize;

  private readonly tokens = computed(() => tokenize(this.text()));

  /**
   * 同一個字在文章裡出現很多次，但難點只跟拼法有關 —— 查一次就夠。
   * 字典還沒載好時這裡會全部回 OOV，載好之後 signal 變動會自動重算。
   */
  private readonly analyses = computed(() => {
    const rules = this.rules();
    const ready = this.dict.ready();
    const cache = new Map<string, Analysis>();
    if (!ready) return cache;
    for (const t of this.tokens()) {
      if (!t.isWord) continue;
      const key = t.text.toLowerCase();
      if (!cache.has(key)) cache.set(key, analyzeEntry(this.dict.lookup(t.text), rules));
    }
    return cache;
  });

  readonly shown = computed<Shown[]>(() => {
    const cache = this.analyses();
    const onlyHard = this.onlyHard();
    const onlyMarked = this.onlyMarked();
    return this.tokens().map((token) => {
      if (!token.isWord) return { token, analysis: OOV, marked: false, visible: true };
      const analysis = cache.get(token.text.toLowerCase()) ?? OOV;
      const marked = this.marked.has(token.text);
      const visible = (!onlyHard || analysis.lv > 0) && (!onlyMarked || marked);
      return { token, analysis, marked, visible };
    });
  });

  readonly stats = computed(() => {
    const seen = new Set<string>();
    let words = 0, hard = 0, warn = 0, oov = 0;
    for (const s of this.shown()) {
      if (!s.token.isWord) continue;
      words++;
      const key = s.token.text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      if (s.analysis.oov) oov++;
      else if (s.analysis.lv === 2) hard++;
      else if (s.analysis.lv === 1) warn++;
    }
    return { words, unique: seen.size, hard, warn, oov };
  });

  readonly selectedAnalysis = computed(() => {
    const w = this.selected();
    if (!w) return null;
    return this.analyses().get(w.toLowerCase()) ?? OOV;
  });

  readonly selectedSentence = computed(() => {
    const w = this.selected();
    if (!w) return null;
    const hit = this.tokens().find((t) => t.isWord && t.text.toLowerCase() === w.toLowerCase());
    return hit?.at === undefined ? null : sentenceAt(this.text(), hit.at);
  });

  readonly isSelectedMarked = computed(() => {
    const w = this.selected();
    return w ? this.marked.has(w) : false;
  });

  analyze(): void {
    this.text.set(this.draft());
    this.selected.set(null);
  }

  clear(): void {
    this.draft.set('');
    this.text.set('');
    this.selected.set(null);
  }

  toggleRule(id: RuleId): void {
    this.rules.update((r) => ({ ...r, [id]: !r[id] }));
  }

  toggleMark(): void {
    const w = this.selected();
    if (w) this.marked.toggle(w);
  }
}
