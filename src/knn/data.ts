export type Coordinates = readonly [number, number];
export type Sample = { id: number; values: Coordinates; label: string };
export type Dataset = { name: string; axes: readonly [string, string]; query: Coordinates; rows: readonly Sample[]; bounds: readonly [Coordinates, Coordinates]; unit: string };

export const animals: Dataset = {
  name: 'สัตว์ปริศนา', axes: ['ความยาวลำตัว (ซม.)', 'ความยาวหาง (ซม.)'], unit: 'ซม.',
  query: [20, 10], bounds: [[15, 25], [8, 16]], rows: [
    { id: 1, values: [21, 10], label: 'A' }, { id: 2, values: [21, 11], label: 'B' },
    { id: 3, values: [22, 12], label: 'B' }, { id: 4, values: [16, 10], label: 'A' },
    { id: 5, values: [23, 14], label: 'B' },
  ],
};

export const fruits: Dataset = {
  name: 'ผลไม้ X', axes: ['กินได้ทั้งเปลือก (0/1)', 'มีเมล็ด (0/1)'], unit: 'หน่วย',
  query: [1, 1], bounds: [[0, 1], [0, 1]], rows: [
    { id: 1, values: [0, 0], label: 'กล้วย' }, { id: 2, values: [1, 1], label: 'แอปเปิล' },
    { id: 3, values: [0, 1], label: 'มะละกอ' }, { id: 4, values: [0, 0], label: 'กล้วย' },
    { id: 5, values: [1, 1], label: 'แอปเปิล' },
  ],
};

export const sports: Dataset = {
  name: 'กีฬา X', axes: ['ลูกบอลกลม (0/1)', 'ตาข่ายกลางสนาม (0/1)'], unit: 'หน่วย',
  query: [0, 1], bounds: [[0, 1], [0, 1]], rows: [
    { id: 1, values: [1, 0], label: 'ฟุตบอล' }, { id: 2, values: [0, 1], label: 'แบดมินตัน' },
    { id: 3, values: [0, 0], label: 'วิ่ง' }, { id: 4, values: [1, 0], label: 'ฟุตบอล' },
    { id: 5, values: [0, 0], label: 'วิ่ง' },
  ],
};

export const distance = (p: Coordinates, q: Coordinates) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const rank = (dataset: Dataset, query = dataset.query) => dataset.rows
  .map(row => ({ ...row, distance: distance(query, row.values) }))
  .sort((a, b) => a.distance - b.distance || a.id - b.id);

export function classify(dataset: Dataset, k: number, query = dataset.query) {
  const neighbors = rank(dataset, query).slice(0, k);
  const labels = [...new Set(dataset.rows.map(row => row.label))];
  const counts = labels.map(label => ({ label, count: neighbors.filter(row => row.label === label).length }));
  const max = Math.max(...counts.map(item => item.count));
  return { neighbors, counts, winners: counts.filter(item => item.count === max).map(item => item.label) };
}

export const outcome = (winners: string[]) => winners.length === 1 ? winners[0] : `${winners.join(' กับ ')} เสมอกัน`;
