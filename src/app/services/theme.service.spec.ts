import { TestBed } from '@angular/core/testing';

import { THEME_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  const reset = () => {
    localStorage.removeItem(THEME_KEY);
    root.removeAttribute('data-theme');
  };
  const systemDark = (matches: boolean) =>
    spyOn(window, 'matchMedia').and.returnValue({
      matches,
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as MediaQueryList);

  beforeEach(reset);
  afterEach(reset);

  it('沒選過就跟系統，而且不寫 data-theme', () => {
    systemDark(true);
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('dark');
    expect(root.hasAttribute('data-theme')).toBeFalse();
  });

  it('切換之後套用到 <html> 並記住', () => {
    systemDark(false);
    const service = TestBed.inject(ThemeService);
    service.toggle();
    expect(service.theme()).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('存過的選擇優先於系統設定', () => {
    localStorage.setItem(THEME_KEY, 'light');
    systemDark(true);
    expect(TestBed.inject(ThemeService).theme()).toBe('light');
    expect(root.getAttribute('data-theme')).toBe('light');
  });
});
