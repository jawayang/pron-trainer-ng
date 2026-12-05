export interface Token {
  text: string;
  isWord: boolean;
  /** 在原文裡的起始位置，只有 isWord 為 true 時才有 */
  at?: number;
}

/** 把一段文字切成「單字」與「單字之間的東西」，順序保留，可還原原文 */
export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  const re = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), isWord: false });
    out.push({ text: m[0], isWord: true, at: m.index });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), isWord: false });
  return out;
}
