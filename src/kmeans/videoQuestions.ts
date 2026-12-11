import { coords, example } from './math';
import type { KMEANS_VIDEO_CUE_TIMES } from '../account/learningTypes';

export const videoQuestions = [
  { title: 'ความหมายของ K-Means', prompt: 'K-Means ใช้ทำอะไร?', options: ['จัดข้อมูลเข้ากลุ่มตามความใกล้กับจุดศูนย์กลาง', 'ทำนายค่าจากตัวอย่างที่มีคำตอบกำกับ', 'กรองแถวที่มีค่าว่างออกจากตาราง', 'เรียงข้อมูลจากค่าน้อยไปหาค่ามาก'], answer: 0, explanation: 'K-Means จัดจุดที่คล้ายกันตามระยะทางถึง Centroid และหาค่าเฉลี่ยเพื่ออัปเดตศูนย์กลาง' },
  { title: 'ค่า K', prompt: 'ถ้าตั้ง K = 3 เรากำหนดอะไร?', options: ['ใช้ข้อมูล 3 จุด', 'คำนวณให้ครบ 3 รอบ', 'จัดข้อมูลเป็น 3 กลุ่ม', 'กำหนดให้ข้อมูลมี 3 ตัวแปร'], answer: 2, explanation: 'K ระบุจำนวนกลุ่มที่ต้องการ จึงกำหนดจำนวน Centroid เริ่มต้นด้วย' },
  { title: 'หน้าที่ของ Centroid', prompt: 'Centroid มีหน้าที่อะไรใน K-Means?', options: ['เป็นจุดที่อยู่ไกลสมาชิกที่สุด', 'เป็นตำแหน่งตัวแทนกลุ่มที่ใช้เทียบระยะและอัปเดตจากค่าเฉลี่ย', 'เป็นป้ายชื่อเดิมที่ติดมากับข้อมูล', 'เป็นระยะเฉลี่ยระหว่างทุกคู่ของจุดในกลุ่ม'], answer: 1, explanation: 'ระบบใช้ Centroid เทียบระยะเพื่อจัดกลุ่ม และคำนวณค่าเฉลี่ยพิกัดของสมาชิกเพื่ออัปเดตตำแหน่ง' },
  { title: 'ระยะทางยูคลิด', prompt: 'B = (2, 4) อยู่ห่างจาก C1 = (1, 2) เท่าไร?', options: ['√5 หน่วย', '3 หน่วย', '5 หน่วย', '√3 หน่วย'], answer: 0, explanation: 'ใช้ √[(2 − 1)² + (4 − 2)²] จึงได้ √(1 + 4) = √5 หน่วย' },
  { title: 'เลือกกลุ่มที่ใกล้ที่สุด', prompt: 'หากจุดหนึ่งอยู่ห่างจาก C1, C2 และ C3 เป็น 2, 5 และ 7 หน่วย ตามลำดับ จะเข้ากลุ่มใด?', options: ['กลุ่ม C3', 'กลุ่ม C1', 'กลุ่ม C2', 'ยังตัดสินไม่ได้จนกว่าจะอัปเดต Centroid'], answer: 1, explanation: 'ขั้น Assignment เลือก Centroid ที่ระยะสั้นที่สุด จากตัวอย่างคือ C1 ที่ระยะ 2 หน่วย' },
  { title: 'อัปเดต Centroid', prompt: 'กลุ่มที่มี D = (6, 7), E = (7, 8) และ F = (8, 6) มี Centroid ใหม่ที่พิกัดใด?', options: ['(6, 7)', '(8, 8)', coords(example[0].updated[1]), '(7, 8)'], answer: 2, explanation: 'แกน x เฉลี่ยได้ (6 + 7 + 8) ÷ 3 = 7 และแกน y เฉลี่ยได้ (7 + 8 + 6) ÷ 3 = 7' },
  { title: 'เงื่อนไขหยุด', prompt: 'เมื่อใดที่ K-Means ลู่เข้าในการทดลองนี้?', options: ['เมื่อ Centroid ไม่ขยับหรือขยับไม่เกินเกณฑ์', 'เมื่อทุกกลุ่มมีสมาชิกเท่ากัน', 'เมื่อคำนวณครบ K รอบ', 'เมื่อ Centroid ทุกตัวซ้อนกัน'], answer: 0, explanation: 'ตรวจระยะที่ Centroid เคลื่อนหลังอัปเดต หากทุกจุดขยับไม่เกินเกณฑ์ ระบบหยุดวนซ้ำ' },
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
