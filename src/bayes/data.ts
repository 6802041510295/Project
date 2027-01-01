export type Sample = readonly [id: string, first: string, second: string, label: string];
export type Features = readonly [string, string];
export type Dataset = {
  name: string; idLabel: string; axes: Features; values: readonly [Features, Features];
  labels: Features; query: Features; samples: readonly Sample[];
};
export type Fraction = readonly [number, number];

export const weather: Dataset = {
  name: 'สภาพอากาศย้อนหลัง 8 วัน', idLabel: 'วันที่', axes: ['เมฆดำตอนเช้า', 'ลมแรงตอนเช้า'],
  values: [['มี', 'ไม่มี'], ['ใช่', 'ไม่ใช่']], labels: ['ฝนตก', 'ฝนไม่ตก'], query: ['มี', 'ใช่'],
  samples: [
    ['1', 'มี', 'ใช่', 'ฝนตก'], ['2', 'มี', 'ใช่', 'ฝนตก'], ['3', 'มี', 'ใช่', 'ฝนตก'],
    ['4', 'มี', 'ไม่ใช่', 'ฝนตก'], ['5', 'มี', 'ใช่', 'ฝนไม่ตก'],
    ['6', 'ไม่มี', 'ไม่ใช่', 'ฝนไม่ตก'], ['7', 'ไม่มี', 'ไม่ใช่', 'ฝนไม่ตก'], ['8', 'ไม่มี', 'ไม่ใช่', 'ฝนไม่ตก'],
  ],
};

export const parcels: Dataset = {
  name: 'พัสดุ A–I', idLabel: 'พัสดุ', axes: ['ความหนาของกล่อง', 'วัสดุกันกระแทก'],
  values: [['บาง', 'หนา'], ['ไม่ใส่', 'ใส่']], labels: ['บุบ', 'ไม่บุบ'], query: ['บาง', 'ไม่ใส่'],
  samples: [
    ['A', 'บาง', 'ไม่ใส่', 'บุบ'], ['B', 'บาง', 'ไม่ใส่', 'บุบ'], ['C', 'บาง', 'ไม่ใส่', 'บุบ'],
    ['D', 'บาง', 'ใส่', 'บุบ'], ['E', 'หนา', 'ไม่ใส่', 'บุบ'], ['F', 'หนา', 'ไม่ใส่', 'บุบ'],
    ['G', 'บาง', 'ใส่', 'ไม่บุบ'], ['H', 'หนา', 'ไม่ใส่', 'ไม่บุบ'], ['I', 'หนา', 'ใส่', 'ไม่บุบ'],
  ],
};

export function reduce([top, bottom]: Fraction): Fraction {
  let a = top, b = bottom;
  while (b) [a, b] = [b, a % b];
  return [top / a, bottom / a];
}

export const decimal = ([top, bottom]: Fraction) => top / bottom;
export const fraction = ([top, bottom]: Fraction) => `${top}/${bottom}`;

export function calculate(dataset: Dataset, input = dataset.query) {
  return dataset.labels.map(label => {
    const rows = dataset.samples.filter(item => item[3] === label);
    const prior: Fraction = [rows.length, dataset.samples.length];
    const first: Fraction = [rows.filter(item => item[1] === input[0]).length, rows.length];
    const second: Fraction = [rows.filter(item => item[2] === input[1]).length, rows.length];
    const score = rows.length ? reduce([prior[0] * first[0] * second[0], prior[1] * first[1] * second[1]]) : [0, 1] as const;
    return { label, rows, prior, first, second, score };
  });
}

export function prediction(scores: ReturnType<typeof calculate>) {
  const [a, b] = scores;
  const difference = a.score[0] * b.score[1] - b.score[0] * a.score[1];
  if (difference) return difference > 0 ? a.label : b.label;
  return a.score[0] === 0 ? 'ทั้งสองคลาสได้ 0 จึงยังสรุปไม่ได้จากข้อมูลชุดนี้' : 'คะแนนเท่ากัน';
}
