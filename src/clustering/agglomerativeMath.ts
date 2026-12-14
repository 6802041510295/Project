export const points = [
  { id: 'A', x: 1, y: 2 }, { id: 'B', x: 3, y: 2 },
  { id: 'C', x: 9, y: 2 }, { id: 'D', x: 12, y: 2 },
];

export type Cluster = number[];
export type Linkage = 'single' | 'complete' | 'average' | 'ward';
export type Merge = { left: Cluster; right: Cluster; height: number };
export const clusterName = (cluster: Cluster) => cluster.map(i => points[i].id).join('');
export const rounded = (value: number) => Number(value.toFixed(2)).toString();
export const distance = (a: number, b: number, data = points) => Math.hypot(data[a].x - data[b].x, data[a].y - data[b].y);

export function clusterDistance(a: Cluster, b: Cluster, linkage: Linkage, data = points) {
  if (linkage === 'ward') {
    const mean = (group: Cluster, axis: 'x' | 'y') => group.reduce((sum, i) => sum + data[i][axis], 0) / group.length;
    const separation = Math.hypot(mean(a, 'x') - mean(b, 'x'), mean(a, 'y') - mean(b, 'y'));
    return a.length * b.length / (a.length + b.length) * separation ** 2;
  }
  const pairs = a.flatMap(i => b.map(j => distance(i, j, data)));
  if (linkage === 'single') return Math.min(...pairs);
  if (linkage === 'complete') return Math.max(...pairs);
  return pairs.reduce((sum, d) => sum + d, 0) / pairs.length;
}

export function mergeClusters(linkage: Linkage, data = points) {
  let groups = data.map((_, i) => [i]);
  const stages = [groups];
  const merges: Merge[] = [];
  while (groups.length > 1) {
    let left = groups[0], right = groups[1], height = clusterDistance(left, right, linkage, data);
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const candidate = clusterDistance(groups[i], groups[j], linkage, data);
        if (candidate < height) {
          left = groups[i];
          right = groups[j];
          height = candidate;
        }
      }
    }
    merges.push({ left, right, height });
    groups = [...groups.filter(group => group !== left && group !== right), [...left, ...right].sort((a, b) => a - b)]
      .sort((a, b) => a[0] - b[0]);
    stages.push(groups);
  }
  return { merges, stages };
}
