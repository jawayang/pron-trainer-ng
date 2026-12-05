import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DICT_TEXT } from '../core/testing/dict.fixture';
import { DictService } from '../services/dict.service';
import { Analyzer } from './analyzer';

describe('Analyzer', () => {
  let fixture: ComponentFixture<Analyzer>;
  let http: HttpTestingController;
  let dict: DictService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Analyzer],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    dict = TestBed.inject(DictService);
    fixture = TestBed.createComponent(Analyzer);
    fixture.componentInstance.draft.set('Months of weathering. Record it.');
    fixture.componentInstance.analyze();
    fixture.detectChanges();
  });

  afterEach(() => localStorage.clear());

  const chips = () => Array.from(
    fixture.nativeElement.querySelectorAll('app-word-chip button') as NodeListOf<HTMLButtonElement>,
  );
  const loadDict = () => {
    dict.loadCmudict();
    http.expectOne('cmudict.txt').flush(DICT_TEXT);
    fixture.detectChanges();
  };

  it('字典還沒載好也能顯示內容', () => {
    expect(chips().map((b) => b.textContent?.trim()))
      .toEqual(['Months', 'of', 'weathering', 'Record', 'it']);
    expect(chips().every((b) => !b.classList.contains('lv2'))).toBeTrue();
  });

  it('字典載好之後自動重新標記，不用再按一次分析', () => {
    loadDict();
    const months = chips().find((b) => b.textContent?.trim() === 'Months')!;
    expect(months.classList).toContain('lv2');
    // weathering 不在測試字典裡，應該標成查不到
    expect(chips().find((b) => b.textContent?.trim() === 'weathering')!.classList).toContain('oov');
  });

  it('統計數字跟著篩選條件變', () => {
    loadDict();
    expect(fixture.componentInstance.stats().words).toBe(5);

    fixture.componentInstance.onlyHard.set(true);
    fixture.detectChanges();
    // 只留下有標記的字：Months（θ 與字尾叢集）與 Record（多重發音、重音）
    expect(chips().map((b) => b.textContent?.trim())).toEqual(['Months', 'Record']);
  });

  it('關掉規則之後對應的標記就消失', () => {
    loadDict();
    fixture.componentInstance.toggleRule('th');
    fixture.componentInstance.toggleRule('cluster');
    fixture.componentInstance.toggleRule('coda');
    fixture.detectChanges();
    expect(chips().find((b) => b.textContent?.trim() === 'Months')!.classList)
      .not.toContain('lv2');
  });

  it('點字會選取，並且找出它所在的句子', () => {
    loadDict();
    chips().find((b) => b.textContent?.trim() === 'Months')!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.selected()).toBe('Months');
    expect(fixture.componentInstance.selectedSentence()).toBe('Months of weathering.');
    expect(fixture.nativeElement.textContent).toContain('ˈmʌnθs');
  });

  it('標記不熟之後會進入清單', () => {
    loadDict();
    chips().find((b) => b.textContent?.trim() === 'Months')!.click();
    fixture.detectChanges();
    fixture.componentInstance.toggleMark();
    fixture.detectChanges();

    expect(fixture.componentInstance.isSelectedMarked()).toBeTrue();
    expect(fixture.nativeElement.querySelector('app-marked-list')!.textContent)
      .toContain('months');
  });

  it('清空會把文章與選取狀態一起清掉', () => {
    loadDict();
    fixture.componentInstance.clear();
    fixture.detectChanges();
    expect(chips().length).toBe(0);
    expect(fixture.componentInstance.selected()).toBeNull();
  });
});
