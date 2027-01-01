export const outcomes = ['TP', 'FP', 'FN', 'TN'] as const;
type Outcome = typeof outcomes[number];
type Counts = Record<Outcome, number>;

export function outcome(actual: boolean, predicted: boolean): Outcome {
  if (predicted) return actual ? 'TP' : 'FP';
  return actual ? 'FN' : 'TN';
}

export function countsForClass(matrix: readonly (readonly number[])[], positive: number): Counts {
  const counts = { TP: 0, FP: 0, FN: 0, TN: 0 };
  matrix.forEach((row, predicted) => row.forEach((count, actual) => {
    counts[outcome(actual === positive, predicted === positive)] += count;
  }));
  return counts;
}

export function scores({ TP, FP, FN, TN }: Counts) {
  const ratio = (numerator: number, denominator: number) => denominator === 0 ? null : numerator / denominator;
  const precision = ratio(TP, TP + FP);
  const recall = ratio(TP, TP + FN);
  const f1 = precision === null || recall === null ? null : ratio(2 * precision * recall, precision + recall);
  return { accuracy: ratio(TP + TN, TP + FP + FN + TN), precision, recall, f1 };
}

export const baseballDays = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(day => ({
  day,
  actual: [3, 4, 5, 7, 9, 10].includes(day),
  predicted: [4, 6, 7, 10].includes(day),
}));

export const baseballCounts = baseballDays.reduce((counts, { actual, predicted }) => {
  counts[outcome(actual, predicted)] += 1;
  return counts;
}, { TP: 0, FP: 0, FN: 0, TN: 0 });

export const practiceMatrix = [[7, 4], [2, 27]] as const;
export const emailRecords = [
  ['E01', 'สแปม', 'ปกติ'], ['E02', 'ปกติ', 'สแปม'],
  ['E03', 'สแปม', 'สแปม'], ['E04', 'ปกติ', 'ปกติ'],
] as const;
