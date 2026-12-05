import { Entry, Issue, RuleSet, findIssues, levelOf } from './phonology';

export interface Analysis {
  /** 0 = 沒標記，1 = 要注意，2 = 中文沒有這個音 */
  lv: number;
  issues: Issue[];
  entry: Entry | null;
  /** 字典裡查不到（人名、產品名、縮寫） */
  oov: boolean;
}

export const OOV: Analysis = { lv: 0, issues: [], entry: null, oov: true };

export function analyzeEntry(entry: Entry | null, rules: RuleSet): Analysis {
  if (!entry) return OOV;
  const issues = findIssues(entry.phones, entry.variants, rules);
  return { lv: levelOf(issues), issues, entry, oov: false };
}
