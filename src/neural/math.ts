export type Pair = readonly [number, number];
export type Node = { weights: Pair; bias: number };

export const hidden: readonly [Node, Node] = [
  { weights: [1, -0.6], bias: -0.2 }, { weights: [-0.8, 0.9], bias: 0.3 },
];
export const output: Node = { weights: [1.1, -0.7], bias: -0.2 };
export const sample: Pair = [1, 0];

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const stepValue = (z: number) => Number(z > 0);
export const minMax = (value: number, min: number, max: number) => (value - min) / (max - min);
export const weighted = ([a, b]: Pair, node: Node) => a * node.weights[0] + b * node.weights[1] + node.bias;
export const format = (value: number, digits = 2) => value.toFixed(digits);
export const classify = (score: number, threshold: number) => score >= threshold ? 'ส่งตรวจ' : 'ผ่าน';

export function forward(input: Pair) {
  const z: Pair = [weighted(input, hidden[0]), weighted(input, hidden[1])];
  const activations: Pair = [sigmoid(z[0]), sigmoid(z[1])];
  const outputZ = weighted(activations, output);
  return { z, activations, outputZ, score: sigmoid(outputZ) };
}

export function metrics(tp: number, fp: number, fn: number, tn: number) {
  return { accuracy: (tp + tn) / (tp + fp + fn + tn), precision: tp / (tp + fp), recall: tp / (tp + fn) };
}

export const trainingLoss = [[1, 0.38, 0.36], [2, 0.22, 0.30], [3, 0.12, 0.42]] as const;
export const thresholdReview = [[0.40, 15, 10], [0.70, 9, 7]] as const;
