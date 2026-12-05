import { TestBed } from '@angular/core/testing';

import { MarkedStore } from './marked.store';

describe('MarkedStore', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => localStorage.clear());

  it('標記與取消標記，一律用小寫比對', () => {
    const store = TestBed.inject(MarkedStore);
    store.toggle('Months');
    expect(store.has('months')).toBeTrue();
    expect(store.count()).toBe(1);

    store.toggle('months');
    expect(store.has('Months')).toBeFalse();
    expect(store.count()).toBe(0);
  });

  it('清單是排序過的', () => {
    const store = TestBed.inject(MarkedStore);
    ['vision', 'about', 'months'].forEach((w) => store.toggle(w));
    expect(store.list()).toEqual(['about', 'months', 'vision']);
  });

  it('localStorage 壞掉時仍然可用', () => {
    // 隱私模式或容量滿的時候 setItem 會丟例外 —— 存不起來最多是下次要重標，
    // 不該讓畫面掛掉
    spyOn(localStorage, 'setItem').and.throwError('QuotaExceededError');
    const store = TestBed.inject(MarkedStore);
    expect(() => store.toggle('months')).not.toThrow();
    expect(store.has('months')).toBeTrue();
  });

  it('讀到壞資料時當成空清單', () => {
    localStorage.setItem('pron-marked-v1', '{not json');
    const store = TestBed.inject(MarkedStore);
    expect(store.count()).toBe(0);
  });
});
