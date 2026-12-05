import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DICT_TEXT } from './core/testing/dict.fixture';
import { App } from './app';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => localStorage.clear());

  it('開畫面就載入 CMUdict，並顯示筆數', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();                      // 觸發 ngOnInit
    http.expectOne('cmudict.txt').flush(DICT_TEXT);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('19');
    // ECDICT 不該在開畫面時就載 —— 它有 8.7MB
    http.expectNone('ecdict.txt');
  });

  it('設定面板預設收起來', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    http.expectOne('cmudict.txt').flush(DICT_TEXT);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cfg')).toBeNull();
    fixture.componentInstance['showConfig'].set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.cfg')).not.toBeNull();
  });
});
