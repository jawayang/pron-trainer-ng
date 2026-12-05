import { sentenceAt } from './sentence';
import { tokenize } from './tokenize';

describe('tokenize', () => {
  it('切出單字，並且保留單字之間的原文', () => {
    const tokens = tokenize('It took months. Really.');
    expect(tokens.filter((t) => t.isWord).map((t) => t.text))
      .toEqual(['It', 'took', 'months', 'Really']);
    // 還原後必須跟原文一模一樣，不然畫面上的標點會跑掉
    expect(tokens.map((t) => t.text).join('')).toBe('It took months. Really.');
  });

  it('縮寫算一個字', () => {
    expect(tokenize("don't").filter((t) => t.isWord).map((t) => t.text)).toEqual(["don't"]);
    expect(tokenize('don’t').filter((t) => t.isWord).length).toBe(1);
  });

  it('記錄每個字在原文裡的位置', () => {
    const t = tokenize('aa bb');
    expect(t[0].at).toBe(0);
    expect(t[2].at).toBe(3);
  });
});

describe('sentenceAt', () => {
  const text = 'First one. Months of weathering will cloud it. Last one.';

  it('取出該位置所屬的那一句', () => {
    expect(sentenceAt(text, text.indexOf('weathering')))
      .toBe('Months of weathering will cloud it.');
  });

  it('太短或太長的片段不回傳', () => {
    expect(sentenceAt('Hi.', 0)).toBeNull();
    expect(sentenceAt('x'.repeat(500), 10)).toBeNull();
  });
});
