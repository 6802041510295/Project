import type { KMEANS_VIDEO_CUE_TIMES } from '../account/learningTypes';

export const videoQuestions = [
  { kind: 'point', title: 'อ่านพิกัดจากข้อมูล', prompt: 'แตะจุดของผู้ใช้ที่เล่น TikTok 40 นาที และ Instagram 150 นาที', options: ['A', 'B', 'C', 'D', 'E', 'F'], answer: 2, hint: 'อ่าน TikTok จากแกน X และ Instagram จากแกน Y', explanation: 'จุด C มีพิกัด (40, 150) โดยแต่ละแกนวัดเป็นนาทีต่อวัน' },
  { kind: 'setup', title: 'กำหนด K และจุดเริ่มต้น', prompt: 'ตั้งค่าจำนวนกลุ่มและเลือกจุดศูนย์กลางเริ่มต้นให้ตรงกับคลิป', options: ['K = 3 · A, B และ E'], answer: 0, hint: 'ดูจำนวนจุดศูนย์กลาง และตำแหน่งของ C1, C2, C3 ในคลิป', explanation: 'K = 3 หมายถึงแบ่งออกเป็น 3 กลุ่ม ตัวอย่างนี้ใช้ A, B และ E เป็นจุดศูนย์กลางเริ่มต้น' },
  { kind: 'assign', title: 'จัด F เข้ากลุ่ม', prompt: 'รอบแรก F ควรอยู่กลุ่มใด?', options: ['C1', 'C2', 'C3'], answer: 1, hint: 'เปรียบเทียบระยะจาก F ไปยังจุดศูนย์กลางทั้งสาม แล้วเลือกแถบที่สั้นที่สุด', explanation: 'ระยะยูคลิดจาก F ถึง C2 ประมาณ 110.68 หน่วย สั้นกว่าระยะถึง C1 และ C3 จึงเลือกกลุ่ม 2' },
  { kind: 'update', title: 'คำนวณ Centroid ใหม่', prompt: 'หลังรอบแรก จุดศูนย์กลางใหม่ของกลุ่ม B, C และ F อยู่ที่พิกัดใด?', options: ['(75, 125)'], answer: 0, hint: 'บวกพิกัด X ของสมาชิกทั้งสามแล้วหารด้วย 3 จากนั้นทำแบบเดียวกันกับพิกัด Y', explanation: 'X = (75 + 40 + 110) ÷ 3 = 75 และ Y = (60 + 150 + 165) ÷ 3 = 125' },
  { kind: 'stop', title: 'ตรวจการลู่เข้า', prompt: 'เทียบสมาชิกทั้งสองรอบแล้วตัดสินใจว่า K-Means ควรทำอย่างไร', options: ['จัดกลุ่มอีกรอบ', 'หยุดจัดกลุ่ม'], answer: 1, hint: 'เทียบทีละกลุ่มว่ามีใครย้ายออกหรือย้ายเข้าหรือไม่', explanation: 'สมาชิกเหมือนเดิมทั้งสามกลุ่ม ค่าเฉลี่ยพิกัดจึงคงเดิมและหยุดจัดกลุ่มได้' },
] as const satisfies { length: typeof KMEANS_VIDEO_CUE_TIMES.length };

export type VideoQuestion = (typeof videoQuestions)[number];
export type Cue = { index: number; time: number };

export function getCues(times: readonly number[], duration: number): Cue[] {
  return times.map((time, index) => ({ index, time }))
    .filter(({ time }) => time > 0 && time < duration)
    .sort((a, b) => a.time - b.time);
}

export function dueCue(cues: Cue[], answers: Record<number, number>, position: number) {
  return cues.find(cue => cue.time <= position && answers[cue.index] === undefined);
}
