import { DICT_TEXT, DICT_TEXT_WITH_COMMENT } from './testing/dict.fixture';
import {
  AZURE_OK, azureSafe, findIssues, ipaString, levelOf, lookup, parseCmudict, syllabify,
} from './phonology';

const { dict } = parseCmudict(DICT_TEXT);
const ipaOf = (w: string) => ipaString(lookup(dict, w)!.phones);
const issuesOf = (w: string) => {
  const e = lookup(dict, w)!;
  return findIssues(e.phones, e.variants);
};
const plain = (w: string) => issuesOf(w).map((i) => i.html.replace(/<[^>]+>/g, '')).join(' / ');

describe('lookup', () => {
  it('多重發音從 (2) 開始編號，不是 (1)', () => {
    // 上游套件的 README 寫從 (1) 開始。照著寫的話，8,444 個多重發音的字
    // 會全部只拿到第一種唸法 —— record 的動詞/名詞之分就沒了。
    expect(dict['record(1)']).toBeUndefined();
    expect(dict['record(2)']).toBeDefined();
    expect(lookup(dict, 'record')!.variants.length).toBe(3);
    expect(lookup(dict, 'strength')!.variants.length).toBe(2);
  });

  it('切掉資料裡殘留的 # 註解', () => {
    const { dict: withComment } = parseCmudict(DICT_TEXT_WITH_COMMENT);
    const info = lookup(withComment, 'danish')!;
    expect(info.phones.some((p) => /[#,]/.test(p))).toBeFalse();
    expect(info.phones).toEqual(['D', 'EY1', 'N', 'IH0', 'SH']);
  });

  it('查不到的字回 null，不是丟例外', () => {
    expect(lookup(dict, 'zzzzznotaword')).toBeNull();
  });

  it('查原型鏈上的名字不會炸掉', () => {
    // 一般物件查 "__proto__" 或 "constructor" 會拿到原型鏈上的東西而不是
    // undefined，後面 .split() 就會丟 TypeError
    expect(lookup(dict, '__proto__')).toBeNull();
    expect(lookup(dict, 'constructor')).toBeNull();
  });
});

describe('音節切分', () => {
  it('只接受英語合法的字首組合', () => {
    // bs / nn 都不是合法的 onset，maximal onset 單獨會切錯
    expect(ipaOf('obsidian')).toBe('əbˈsɪd.i.ən');
    expect(ipaOf('unnecessary')).toBe('ənˈnɛs.əˌsɛɹ.i');
    // py 是合法的 onset，所以 computer 切在 kəm | pju
    expect(ipaOf('computer')).toBe('kəmˈpju.tɚ');
  });

  it('重音的鬆母音要閉合自己的音節', () => {
    expect(ipaOf('happy')).toBe('ˈhæp.i');
    expect(ipaOf('city')).toBe('ˈsɪt.i');
    // 緊母音就不適用，子音歸下一個音節的 onset
    expect(ipaOf('paper')).toBe('ˈpeɪ.pɚ');
  });

  it('重音符號本身就是音節分界', () => {
    expect(ipaOf('about')).toBe('əˈbaʊt');
  });

  it('沒有母音的字不會讓切分爆掉', () => {
    for (const w of ['hmm', 'shh']) {
      expect(syllabify(lookup(dict, w)!.phones).length).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('難點偵測', () => {
  it('標出中文母語者真的會卡的字', () => {
    expect(plain('months')).toMatch(/TH/);
    expect(plain('months')).toMatch(/N TH S/);
    expect(levelOf(issuesOf('months'))).toBe(2);

    expect(plain('strength')).toMatch(/S T R/);
    expect(plain('vision')).toMatch(/ZH|ʒ/);
  });

  it('happy 沒有任何典型難點', () => {
    expect(levelOf(issuesOf('happy'))).toBe(0);
  });
});

describe('Azure 音素白名單', () => {
  it('ARPAbet 的 G 要對應 ASCII 的 g (U+0067)', () => {
    // 音標學常用的 ɡ 是 U+0261，Azure 的 en-US 集合不收。兩個字元在畫面上
    // 看不出差別，但 Azure 遇到不認識的音素會拒絕整份 SSML 並回 400 ——
    // 結果是完全沒有聲音，而且影響 13,693 個字。
    expect(AZURE_OK.has('g')).toBeTrue();
    expect(AZURE_OK.has('ɡ')).toBeFalse();
    expect(ipaOf('aalborg')).toContain('g');
    expect(ipaOf('aalborg').codePointAt(ipaOf('aalborg').length - 1)).toBe(0x67);
  });

  it('字典裡每個字產生的音素 Azure 都收得下', () => {
    const bad: string[] = [];
    for (const key of Object.keys(dict)) {
      const info = lookup(dict, key.replace(/\(\d+\)$/, ''));
      if (!info) continue;
      const ipa = ipaString(info.phones);
      if (!azureSafe(ipa)) bad.push(`${key} → /${ipa}/`);
    }
    expect(bad).toEqual([]);
  });
});
