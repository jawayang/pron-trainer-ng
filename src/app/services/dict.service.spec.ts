import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DICT_TEXT, ECDICT_TEXT } from '../core/testing/dict.fixture';
import { DictService } from './dict.service';

describe('DictService', () => {
  let service: DictService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DictService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('一開始是 idle，沒有發出任何請求', () => {
    expect(service.status()).toBe('idle');
    expect(service.ready()).toBeFalse();
    http.expectNone('cmudict.txt');
  });

  it('載入成功後狀態與筆數都更新', () => {
    service.loadCmudict();
    expect(service.status()).toBe('loading');

    const req = http.expectOne('cmudict.txt');
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('text');
    req.flush(DICT_TEXT);

    expect(service.status()).toBe('ready');
    expect(service.ready()).toBeTrue();
    expect(service.cmudictSize()).toBe(19);
    expect(service.lookup('months')!.phones).toEqual(['M', 'AH1', 'N', 'TH', 'S']);
  });

  it('載入失敗不會丟例外，查詢只是回 null', () => {
    service.loadCmudict();
    http.expectOne('cmudict.txt').flush('nope', { status: 500, statusText: 'Server Error' });

    expect(service.status()).toBe('error');
    expect(service.lookup('months')).toBeNull();
  });

  it('重複呼叫不會重複發請求', () => {
    service.loadCmudict();
    http.expectOne('cmudict.txt').flush(DICT_TEXT);
    service.loadCmudict();
    http.expectNone('cmudict.txt');
    expect(service.cmudictSize()).toBe(19);
  });

  it('ECDICT 只載一次，而且第一次查詢只是觸發載入', () => {
    // 8.7MB 的檔案不該開畫面就載，所以第一次 define() 回 null 是預期行為
    expect(service.define('month')).toBeNull();
    http.expectOne('ecdict.txt').flush(ECDICT_TEXT);

    const hit = service.define('month')!;
    expect(hit.word).toBe('month');
    expect(hit.zh[0]).toContain('月');

    service.define('good');
    http.expectNone('ecdict.txt');
  });

  it('查變化形時會還原成原形', () => {
    service.loadEcdict().subscribe();
    http.expectOne('ecdict.txt').flush(ECDICT_TEXT);

    const hit = service.define('months')!;
    expect(hit.word).toBe('month');
    expect(hit.via).toBe('months');
  });
});
