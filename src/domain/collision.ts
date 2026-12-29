/**
 * 灵感碰撞引擎（AC-5.x）：纯函数，无 AI、不碰 IO。
 * 4 条确定性规则模板，把两个已发布项目并置，产出可追溯的研究问题提示。
 * - 排序：priority 降序 + ruleId 稳定排序；seed 控制循环轮换；exclude 去重。
 * - 缺失必需字段的规则不触发（事实分层：没写不等于缺陷）。
 */

export interface CollisionEvidence {
  projectId: number;
  field: string;
  label: string;
  value: string;
}

export interface CollisionPrompt {
  ruleId: string;
  collisionType: string;
  question: string;
  evidence: CollisionEvidence[];
  priority: number;
}

export interface ProjectInput {
  id: number;
  title: string;
  domain: string;
  problem: string | null;
  solution: string | null;
  scenario: string | null;
  opportunity: string | null;
  evidenceStatus: string;
  sources: { label: string; url: string }[];
}

interface RuleTemplate {
  ruleId: string;
  collisionType: string;
  priority: number;
  applies(a: ProjectInput, b: ProjectInput): boolean;
  render(a: ProjectInput, b: ProjectInput): CollisionPrompt;
}

const ev = (projectId: number, field: string, label: string, value: string): CollisionEvidence => ({
  projectId,
  field,
  label,
  value,
});

const RULES: RuleTemplate[] = [
  {
    ruleId: 'T1',
    collisionType: 'same_domain',
    priority: 4,
    applies: (a, b) => a.domain === b.domain && !!a.solution && !!b.solution,
    render: (a, b) => ({
      ruleId: 'T1',
      collisionType: 'same_domain',
      priority: 4,
      question: `${a.title} 的做法是「${a.solution}」，${b.title} 的做法是「${b.solution}」，两者在同一问题的哪个环节不同？`,
      evidence: [
        ev(a.id, 'solution', '做法', a.solution!),
        ev(b.id, 'solution', '做法', b.solution!),
        ...(a.problem ? [ev(a.id, 'problem', '问题', a.problem)] : []),
        ...(b.problem ? [ev(b.id, 'problem', '问题', b.problem)] : []),
      ],
    }),
  },
  {
    ruleId: 'T2',
    collisionType: 'cross_domain',
    priority: 3,
    applies: (a, b) => a.domain !== b.domain && !!a.solution && !!b.scenario,
    render: (a, b) => ({
      ruleId: 'T2',
      collisionType: 'cross_domain',
      priority: 3,
      question: `${a.title} 的「${a.solution}」能否用于 ${b.title} 的「${b.scenario}」？需要满足什么条件？`,
      evidence: [ev(a.id, 'solution', '做法', a.solution!), ev(b.id, 'scenario', '场景', b.scenario!)],
    }),
  },
  {
    ruleId: 'T3',
    collisionType: 'contradiction',
    priority: 2,
    applies: (a, b) => !!a.opportunity && !!b.opportunity,
    render: (a, b) => ({
      ruleId: 'T3',
      collisionType: 'contradiction',
      priority: 2,
      question: `${a.title} 的局限是「${a.opportunity}」，${b.title} 的局限是「${b.opportunity}」，两者能否互相补偿？`,
      evidence: [ev(a.id, 'opportunity', '局限', a.opportunity!), ev(b.id, 'opportunity', '局限', b.opportunity!)],
    }),
  },
  {
    ruleId: 'T4',
    collisionType: 'evidence_gap',
    priority: 1,
    applies: (a, b) => !!a.evidenceStatus && !!b.evidenceStatus && (a.sources.length > 0 || b.sources.length > 0),
    render: (a, b) => {
      const aHas = a.sources.length > 0;
      const bHas = b.sources.length > 0;
      const question =
        aHas && !bHas
          ? `${a.title} 有来源，${b.title} 还缺验证；${b.title} 能否借用 ${a.title} 的来源？`
          : !aHas && bHas
            ? `${b.title} 有来源，${a.title} 还缺验证；${a.title} 能否借用 ${b.title} 的来源？`
            : `${a.title} 与 ${b.title} 都有来源，两者的证据强度有何差异？`;
      const evidence = [
        ev(a.id, 'evidenceStatus', '证据状态', a.evidenceStatus),
        ev(b.id, 'evidenceStatus', '证据状态', b.evidenceStatus),
        ...(aHas ? [ev(a.id, 'sources', '来源', a.sources.map((s) => s.label).join('、'))] : []),
        ...(bHas ? [ev(b.id, 'sources', '来源', b.sources.map((s) => s.label).join('、'))] : []),
      ];
      return { ruleId: 'T4', collisionType: 'evidence_gap', priority: 1, question, evidence };
    },
  },
];

function rotate<T>(arr: T[], n: number): T[] {
  if (arr.length === 0) return arr;
  const k = ((n % arr.length) + arr.length) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

/** 单条规则渲染（供快照生成）；规则不适用返回 null。 */
export function renderRule(ruleId: string, a: ProjectInput, b: ProjectInput): CollisionPrompt | null {
  const rule = RULES.find((r) => r.ruleId === ruleId);
  if (!rule || !rule.applies(a, b)) return null;
  return rule.render(a, b);
}

/** 碰撞主入口：确定性排序 + seed 轮换 + exclude 去重。 */
export function collide(
  a: ProjectInput,
  b: ProjectInput,
  seed: number,
  exclude: string[],
): { prompts: CollisionPrompt[]; exhausted: boolean } {
  const applicable = RULES.filter((r) => r.applies(a, b));
  const sorted = [...applicable].sort((x, y) => y.priority - x.priority || x.ruleId.localeCompare(y.ruleId));
  const rotated = rotate(sorted, seed);
  const remaining = rotated.filter((r) => !exclude.includes(r.ruleId));
  return { prompts: remaining.map((r) => r.render(a, b)), exhausted: remaining.length === 0 };
}
