import type { KMEANS_VIDEO_CUE_TIMES } from '../account/learningTypes';

export const videoQuestions = [
  { title: 'ตัวแปรที่ใช้', prompt: 'ใช้ข้อมูลใดจัดกลุ่มลูกค้าในกรณีนี้', options: ['จำนวนครั้งที่ส่ง SMS และใช้โทรศัพท์', 'ยอดซื้อและอายุ', 'รหัสลูกค้าและอายุ', 'จำนวนวันใช้งานและค่าโทร'], answer: 0, explanation: 'รหัสใช้ติดตามลูกค้า ส่วนพฤติกรรมการใช้บริการทั้งสองอย่างใช้คำนวณระยะทาง' },
  { title: 'อ่านพิกัด', prompt: 'ลูกค้า D ส่ง SMS 125 ครั้ง และใช้โทรศัพท์ 21 ครั้ง พิกัดคือข้อใด', options: ['(21, 125)', '(125, 23)', '(125, 21)', '(105, 21)'], answer: 2, explanation: 'แกน X แทนจำนวนครั้งที่ส่ง SMS และแกน Y แทนจำนวนครั้งที่ใช้โทรศัพท์' },
  { title: 'จุดเริ่มต้น', prompt: 'เมื่อกำหนด K = 3 ตัวอย่างนี้เลือกใครเป็นศูนย์กลางเริ่มต้น', options: ['A, B, C', 'A, C, E', 'B, D, F', 'A, D, F'], answer: 1, explanation: 'ใช้ลูกค้าลำดับที่ 1, 3 และ 5 ซึ่งแทนด้วย A, C และ E ตามลำดับ' },
  { title: 'ระยะทางยูคลิด', prompt: 'รอบแรก B (32, 44) ห่างจาก C2 (41, 30) เท่าไร', options: ['√277 ≈ 16.64', '277', '√10025 ≈ 100.12', '23'], answer: 0, explanation: '√[(32 − 41)² + (44 − 30)²] = √(81 + 196) = √277' },
  { title: 'จัดกลุ่ม', prompt: 'รอบแรก F อยู่ห่างจาก C1, C2 และ C3 ประมาณ 24.04, 93.39 และ 129.73 ตามลำดับ ต้องเลือกกลุ่มใด', options: ['กลุ่ม 2', 'กลุ่ม 1', 'กลุ่ม 3', 'ทั้งสามกลุ่ม'], answer: 1, explanation: '24.04 เป็นระยะที่สั้นที่สุด จึงเลือกกลุ่ม 1 ร่วมกับ A' },
  { title: 'เฉลี่ยพิกัด', prompt: 'D (125, 21) และ E (105, 23) ให้ศูนย์กลางใหม่ที่พิกัดใด', options: ['(230, 44)', '(105, 23)', '(115, 22)', '(22, 115)'], answer: 2, explanation: 'X = (125 + 105) ÷ 2 = 115 และ Y = (21 + 23) ÷ 2 = 22' },
  { title: 'เงื่อนไขหยุด', prompt: 'เมื่อใดที่ K-Means ลู่เข้าในการทดลองนี้', options: ['เมื่อ Centroid ไม่ขยับหรือขยับไม่เกินเกณฑ์', 'เมื่อทุกกลุ่มมีสมาชิกเท่ากัน', 'เมื่อคำนวณครบ K รอบ', 'เมื่อ Centroid ทุกตัวซ้อนกัน'], answer: 0, explanation: 'ตรวจระยะที่ Centroid เคลื่อนหลังอัปเดต หากทุกจุดขยับไม่เกินเกณฑ์ ระบบหยุดวนซ้ำ' },
] as const satisfies { length: typeof KMEANS_VIDEO_CUE_TIMES.length };

export type Cue = { index: number; time: number };

export function getCues(times: readonly number[], duration: number): Cue[] {
  return times.map((time, index) => ({ index, time }))
    .filter(({ time }) => time > 0 && time < duration)
    .sort((a, b) => a.time - b.time);
}

export function dueCue(cues: Cue[], answers: Record<number, number>, position: number) {
  return cues.find(cue => cue.time <= position && answers[cue.index] === undefined);
}
