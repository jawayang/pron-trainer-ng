import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Analysis, OOV } from '../core/analyze';
import { WordChip } from './word-chip';

const analysis = (lv: 0 | 1 | 2): Analysis => ({
  lv,
  issues: lv ? [{ lv: lv as 1 | 2, html: 'x' }] : [],
  entry: { key: 'months', variants: ['M AH1 N TH S'], phones: ['M', 'AH1', 'N', 'TH', 'S'] },
  oov: false,
});

describe('WordChip', () => {
  let fixture: ComponentFixture<WordChip>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WordChip] }).compileComponents();
    fixture = TestBed.createComponent(WordChip);
  });

  const button = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;

  it('顯示單字本身', () => {
    fixture.componentRef.setInput('word', 'months');
    fixture.componentRef.setInput('analysis', analysis(2));
    fixture.detectChanges();
    expect(button().textContent?.trim()).toBe('months');
  });

  it('難度對應到 class，不是 inline style', () => {
    fixture.componentRef.setInput('word', 'months');
    fixture.componentRef.setInput('analysis', analysis(2));
    fixture.detectChanges();
    expect(button().classList).toContain('lv2');
    expect(button().classList).not.toContain('lv1');

    fixture.componentRef.setInput('analysis', analysis(1));
    fixture.detectChanges();
    expect(button().classList).toContain('lv1');
  });

  it('查不到的字標成 oov', () => {
    fixture.componentRef.setInput('word', 'Eunodata');
    fixture.componentRef.setInput('analysis', OOV);
    fixture.detectChanges();
    expect(button().classList).toContain('oov');
    expect(button().title).toBe('字典查不到');
  });

  it('已標記的字用 aria-pressed 讓輔助科技也知道', () => {
    fixture.componentRef.setInput('word', 'months');
    fixture.componentRef.setInput('analysis', analysis(2));
    fixture.componentRef.setInput('marked', true);
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(button().classList).toContain('marked');
  });

  it('點擊時把單字往外送', () => {
    fixture.componentRef.setInput('word', 'months');
    fixture.componentRef.setInput('analysis', analysis(2));
    fixture.detectChanges();

    const picked: string[] = [];
    fixture.componentInstance.picked.subscribe((w) => picked.push(w));
    button().click();
    expect(picked).toEqual(['months']);
  });
});
