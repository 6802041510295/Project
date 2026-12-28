export const features = ['price', 'promotion', 'need'] as const;
export type Feature = typeof features[number];
export type Choice = 0 | 1;
export type Inputs = Record<Feature, Choice>;
export type TrainingRow = Inputs & { id: number; buys: boolean };

export const featureLabels: Record<Feature, string> = {
  price: 'ราคา', promotion: 'โปรโมชัน', need: 'ความจำเป็น',
};
export const featureValues: Record<Feature, readonly [string, string]> = {
  price: ['ถูก', 'แพง'],
  promotion: ['ไม่มี', 'มี'],
  need: ['ไม่จำเป็น', 'จำเป็น'],
};
export const choices = [0, 1] as const;

// ใบเนื้อหา Decision Tree รูปที่ 1 (หน้า 7 ของไฟล์ PDF)
export const purchases: readonly TrainingRow[] = [
  { id: 1, price: 0, promotion: 1, need: 1, buys: true },
  { id: 2, price: 0, promotion: 0, need: 0, buys: true },
  { id: 3, price: 1, promotion: 1, need: 1, buys: true },
  { id: 4, price: 1, promotion: 0, need: 1, buys: false },
  { id: 5, price: 0, promotion: 1, need: 0, buys: true },
  { id: 6, price: 1, promotion: 1, need: 0, buys: false },
  { id: 7, price: 1, promotion: 0, need: 1, buys: false },
];

export const classLabel = (buys: boolean) => buys ? 'ซื้อ' : 'ไม่ซื้อ';
export const decimal = (value: number) => value.toFixed(4);

export function entropy(yes: number, no: number) {
  const total = yes + no;
  if (yes === 0 || no === 0) return 0;
  const p = yes / total;
  const q = no / total;
  return -(p * Math.log2(p) + q * Math.log2(q));
}

export function distribution(rows: readonly TrainingRow[]) {
  const yes = rows.filter(row => row.buys).length;
  const no = rows.length - yes;
  return { yes, no, entropy: entropy(yes, no) };
}

export function split(rows: readonly TrainingRow[], feature: Feature) {
  const groups = choices.map(value => {
    const members = rows.filter(row => row[feature] === value);
    const counts = distribution(members);
    const weight = rows.length ? members.length / rows.length : 0;
    return { value, members, ...counts, weight, contribution: weight * counts.entropy };
  });
  const weighted = groups.reduce((sum, group) => sum + group.contribution, 0);
  const gain = distribution(rows).entropy - weighted;
  return { feature, groups, weighted, gain };
}

export type Split = ReturnType<typeof split>;
export function rankedSplits(rows: readonly TrainingRow[], available: readonly Feature[] = features) {
  return available.map(feature => split(rows, feature)).sort((a, b) => b.gain - a.gain);
}

type Condition = { feature: Feature; value: Choice };
export type DecisionNode =
  | { kind: 'leaf'; buys: boolean }
  | { kind: 'split'; feature: Feature; branches: { value: Choice; node: DecisionNode }[] };

export function buildTree(rows: readonly TrainingRow[], available: readonly Feature[] = features, root?: Feature): DecisionNode {
  const { yes, no } = distribution(rows);
  const prediction = yes > no;
  if (!yes || !no || !available.length) return { kind: 'leaf', buys: prediction };
  const { feature, groups } = root ? split(rows, root) : rankedSplits(rows, available)[0];
  const remaining = available.filter(candidate => candidate !== feature);
  return {
    kind: 'split', feature,
    branches: groups.map(({ value, members }) => ({
      value, node: members.length ? buildTree(members, remaining) : { kind: 'leaf', buys: prediction },
    })),
  };
}

export type Rule = { when: Condition[]; buys: boolean };
export function decisionRules(node: DecisionNode, when: Condition[] = []): Rule[] {
  if (node.kind === 'leaf') return [{ when, buys: node.buys }];
  return node.branches.flatMap(({ value, node: child }) =>
    decisionRules(child, [...when, { feature: node.feature, value }]));
}

export function matchesRule(rule: Rule, inputs: Inputs) {
  return rule.when.every(({ feature, value }) => inputs[feature] === value);
}

export const purchaseTree = buildTree(purchases);
