export type Position = { x: number; y: number };
export type Point = Position & { id: string };

export const data: Point[] = [[1, 2], [2, 4], [3, 3], [6, 7], [7, 8], [8, 6], [11, 2], [12, 4], [13, 3]].map(
  ([x, y], i) => ({ id: 'ABCDEFGHI'[i], x, y }),
);
export const initialIds = [0, 3, 6];
export const initial = initialIds.map(i => data[i]);
const exampleGroupName = (index: number) => `กลุ่ม ${index + 1}`;
export const exampleNames = {
  centroid: exampleGroupName,
  group: exampleGroupName,
};
export const colors = ['#2563eb', '#ad5007', '#7045d8', '#087a58', '#c53077', '#444a73', '#a32929', '#006972', '#625319'];
const epsilon = 1e-9;

export function squared(a: Position, b: Position) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

export function format(value: number) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
}

export function coords(p: Position) {
  return `(${format(p.x)}, ${format(p.y)})`;
}

export type Round = {
  centers: Position[];
  distances: number[][];
  assigned: number[];
  groups: Point[][];
  updated: Position[];
  wcssBefore: number;
  wcss: number;
  shift: number;
  stable: boolean;
};

export function run(points: Point[], seeds: Position[]): Round[] {
  let centers = seeds;
  const rounds: Round[] = [];
  for (let count = 0; count < 100; count++) {
    const squares = points.map(point => centers.map(center => squared(point, center)));
    const assigned = squares.map(row => row.indexOf(Math.min(...row)));
    const groups = centers.map((_, j) => points.filter((_, i) => assigned[i] === j));
    const updated = groups.map((group, j) => group.length ? {
      x: group.reduce((sum, p) => sum + p.x, 0) / group.length,
      y: group.reduce((sum, p) => sum + p.y, 0) / group.length,
    } : centers[j]);
    const shift = Math.sqrt(Math.max(...updated.map((p, j) => squared(p, centers[j]))));
    const stable = shift <= epsilon;
    const wcssBefore = squares.reduce((sum, row, i) => sum + row[assigned[i]], 0);
    const wcss = points.reduce((sum, point, i) => sum + squared(point, updated[assigned[i]]), 0);
    rounds.push({ centers, distances: squares.map(row => row.map(Math.sqrt)), assigned, groups, updated, wcssBefore, wcss, shift, stable });
    if (stable) break;
    centers = updated;
  }
  return rounds;
}

export const example = run(data, initial);
export const final = example[example.length - 1];
