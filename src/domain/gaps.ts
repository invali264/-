/**
 * 证据缺口：按确定性规则从 sources / evidenceStatus / nextStep 算出。
 * 纯函数，不碰 IO。规则（对应 PRD §3.5）：
 *  - sources 为空 → 「缺少可复核来源」
 *  - evidenceStatus = assumption → 「仍是假设」
 *  - nextStep 为空 → 「缺少下一步验证动作」
 */
export function computeGaps(
  sources: { label: string; url: string }[],
  evidenceStatus: string,
  nextStep: string | null,
): string[] {
  const gaps: string[] = [];
  if (!sources || sources.length === 0) gaps.push('缺少可复核来源');
  if (evidenceStatus === 'assumption') gaps.push('仍是假设');
  if (!nextStep || nextStep.trim() === '') gaps.push('缺少下一步验证动作');
  return gaps;
}
