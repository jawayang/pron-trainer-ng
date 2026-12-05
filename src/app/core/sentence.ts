/**
 * 找出某個位置所屬的句子，讓 TTS 可以唸「使用者自己貼進來的句子」——
 * 這是真人語料給不了的：公開語料庫只有別人的例句。
 */
export function sentenceAt(text: string, offset: number): string | null {
  if (!text) return null;
  let a = 0;
  let b = text.length;
  for (let i = offset; i > 0; i--) if (/[.!?\n]/.test(text[i - 1])) { a = i; break; }
  for (let i = offset; i < text.length; i++) if (/[.!?]/.test(text[i])) { b = i + 1; break; }
  const s = text.slice(a, b).trim();
  return s.length > 3 && s.length < 400 ? s : null;
}
