/**
 * 測試用的 CMUdict 子集。
 *
 * 出貨的 cmudict.txt 有 3.5MB、13 萬筆，不適合每跑一次單元測試就載一遍；
 * 這裡只留下測試真正用到的字，而且全部照抄出貨資料的原始音素字串。
 * 整本字典的掃描（例如驗 Azure 音素白名單）屬於另一種測試，跑在 CI 上。
 */
export const DICT_LINES = [
  "aalborg\tAO1 L B AO0 R G",
  "aalborg(2)\tAA1 L B AO0 R G",
  "about\tAH0 B AW1 T",
  "city\tS IH1 T IY0",
  "computer\tK AH0 M P Y UW1 T ER0",
  "happy\tHH AE1 P IY0",
  "hmm\tHH M",
  "month\tM AH1 N TH",
  "months\tM AH1 N TH S",
  "obsidian\tAH0 B S IH1 D IY0 AH0 N",
  "paper\tP EY1 P ER0",
  "record\tR AH0 K AO1 R D",
  "record(2)\tR EH1 K ER0 D",
  "record(3)\tR IH0 K AO1 R D",
  "shh\tSH",
  "strength\tS T R EH1 NG K TH",
  "strength(2)\tS T R EH1 NG TH",
  "unnecessary\tAH0 N N EH1 S AH0 S EH2 R IY0",
  "vision\tV IH1 ZH AH0 N",
] as const;

export const DICT_TEXT = DICT_LINES.join('\n') + '\n';

/** 上游 CMUdict 有 22 筆殘留註解，build 時會切掉；這裡刻意保留一筆來驗 lookup() */
export const DICT_TEXT_WITH_COMMENT =
  DICT_TEXT + "danish\tD EY1 N IH0 SH # place, danish\n";

export const ECDICT_TEXT = [
  "month\t月, 一個月的時間\tn. one of the twelve divisions of the calendar year\tzk gk\t412\ts:months",
  "good\t好的; 優良的\tadj. having desirable qualities\tzk\t51\t",
  "best\t最好的; 勝過\tadj. superlative of good\tzk\t330\t0:good",
].join('\n') + '\n';
