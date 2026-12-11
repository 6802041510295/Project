import type { ReactNode } from 'react';
import { coords, exampleNames, format, squared } from './math';
import type { Point, Position, Round } from './math';

export type FormulaStep = { title: string; example: ReactNode; reason: string; next: string };
export const number = (value: number) => value !== 0 && Math.abs(value) < .0001 ? value.toExponential(3) : format(value);
export const result = (value: number) => `${Number(number(value).replaceAll(',', '')) === value ? '=' : '≈'} ${number(value)}`;
const sumText = (values: number[]) => values.map(value => value < 0 ? `(${number(value)})` : number(value)).join(' + ');
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export function distanceSteps(point: Point, round: Round, index: number, target: number, names?: typeof exampleNames): FormulaStep[] {
  const center = round.centers[target];
  const winner = round.assigned[index];
  const distances = round.distances[index];
  const name = names?.centroid(target) ?? `C${target + 1}`;
  const dx = center.x - point.x;
  const dy = center.y - point.y;
  const total = squared(point, center);
  const winnerName = names?.centroid(winner) ?? `C${winner + 1}`;
  const tied = round.centers.filter(c => squared(point, c) === squared(point, round.centers[winner])).length > 1;

  return [
    {
      title: 'อ่านพิกัดทั้งสองจุด',
      example: <><p>{point.id} = <mark>{coords(point)}</mark> · {name} = <mark>{coords(center)}</mark></p><p>(x₁, y₁) = {point.id} · (x₂, y₂) = {name}</p></>,
      reason: 'จุดข้อมูลคือหนึ่งรายการจากตาราง ตัวเลขตัวแรกเป็นค่า X ตามแนวนอน ตัวที่สองเป็นค่า Y ตามแนวตั้ง ส่วน Centroid คือพิกัดที่ใช้แทนกลุ่ม ค่าของมันมาจากจุดเริ่มต้นหรือค่าเฉลี่ยที่ได้ในรอบก่อน',
      next: 'เทียบ X กับ X และ Y กับ Y เพื่อดูว่าพิกัดห่างกันแค่ไหน',
    },
    {
      title: 'ลบพิกัดทีละแกน',
      example: <><p>Δx = {number(center.x)} − ({number(point.x)}) <mark>{result(dx)}</mark></p><p>Δy = {number(center.y)} − ({number(point.y)}) <mark>{result(dy)}</mark></p></>,
      reason: 'นำค่า X ของ Centroid ลบค่า X ของจุดข้อมูล แล้วทำแบบเดียวกันกับ Y วิธีนี้ให้ผลต่างของพิกัดทั้งสองแกนสำหรับจุดที่กำลังเปรียบเทียบ',
      next: 'นำผลต่างแต่ละแกนไปยกกำลังสอง',
    },
    {
      title: 'ยกกำลังสองของผลต่าง',
      example: <><p>(Δx)² = ({number(dx)})² <mark>{result(dx ** 2)}</mark></p><p>(Δy)² = ({number(dy)})² <mark>{result(dy ** 2)}</mark></p></>,
      reason: 'คูณผลต่างแต่ละแกนด้วยตัวเองตามสูตร ค่าที่ได้จะเป็นศูนย์หรือเป็นบวก จึงนำมารวมกันได้โดยที่ผลต่างสองแกนไม่หักล้างกัน',
      next: 'นำค่ากำลังสองของทั้งสองแกนมาบวกกัน',
    },
    {
      title: 'รวมผลต่างที่ยกกำลังสอง',
      example: <p>d² = (Δx)² + (Δy)² = {sumText([dx ** 2, dy ** 2])} <mark>{result(total)}</mark></p>,
      reason: 'ผลรวมนี้ใช้ความต่างของพิกัดทั้ง X และ Y ตามสูตรระยะยูคลิด ค่าที่ได้คือระยะทางยกกำลังสอง (d²)',
      next: 'ตอนนี้ได้ d² แล้ว ถอดรากที่สองเพื่อหาระยะทาง d',
    },
    {
      title: 'ถอดรากที่สอง',
      example: <p>d({point.id}, {name}) = √{number(total)} <mark>{result(distances[target])} หน่วย</mark></p>,
      reason: 'รากที่สองคืนค่าจากความยาวกำลังสองกลับมาเป็นความยาวจริงของเส้นตรงจากจุดข้อมูลถึง Centroid ถ้าสองจุดอยู่ตำแหน่งเดียวกัน ระยะทางเป็นศูนย์',
      next: 'นำระยะทางนี้ไปเทียบกับระยะถึง Centroid ตัวอื่น',
    },
    {
      title: 'เปรียบเทียบทุก Centroid',
      example: <ol className="km-formula-rank">{distances.map((distance, i) => <li key={i}>
        {names?.centroid(i) ?? `C${i + 1}`} · {i === winner ? <mark>{number(distance)} หน่วย · ต่ำสุด</mark> : `${number(distance)} หน่วย`}
      </li>)}</ol>,
      reason: 'วัดจากจุดข้อมูลเดิมไปยังศูนย์กลางทุกกลุ่ม แล้วเปรียบเทียบว่าศูนย์กลางใดอยู่ใกล้ที่สุด ระบบใช้ค่าก่อนปัดในการตัดสิน',
      next: `ใช้ระยะต่ำสุดเพื่อกำหนดกลุ่มของจุด ${point.id}`,
    },
    {
      title: 'เลือกกลุ่มที่ใกล้ที่สุด',
      example: <p>จุด {point.id} <mark>อยู่ใน{names?.group(winner) ?? `กลุ่ม ${winnerName}`}</mark> · ระยะต่ำสุด {number(distances[winner])} หน่วย</p>,
      reason: tied ? `มี Centroid ที่ระยะต่ำสุดเท่ากัน ระบบจึงเลือก ${winnerName} ซึ่งมีหมายเลขน้อยที่สุดในกลุ่มที่เสมอ`
        : `ในรอบนี้ ${winnerName} อยู่ใกล้จุด ${point.id} ที่สุด จึงนับจุดนี้เป็นสมาชิกของกลุ่มนั้น`,
      next: 'นำสมาชิกของแต่ละกลุ่มมาหาค่าเฉลี่ยพิกัดเพื่ออัปเดต Centroid',
    },
  ];
}

export function centroidSteps(round: Round, group: number, names?: typeof exampleNames): FormulaStep[] {
  const name = names?.centroid(group) ?? `C${group + 1}`;
  const groupName = names?.group(group) ?? `กลุ่ม ${name}`;
  const centerName = names ? `จุดศูนย์กลางของ${groupName}` : name;
  const members = round.groups[group];
  const size = members.length;
  const old = round.centers[group];
  const center = round.updated[group];
  if (!size) return [{
    title: 'กลุ่มนี้ไม่มีสมาชิก',
    example: <p>{centerName} เดิม <mark>{coords(old)} → {coords(center)}</mark></p>,
    reason: 'การหาค่าเฉลี่ยต้องมีสมาชิกอย่างน้อยหนึ่งจุด ระบบคงตำแหน่ง Centroid เดิมไว้เพื่อให้ยังใช้เปรียบเทียบได้ในรอบถัดไป',
    next: 'เลือกอีกกลุ่มเพื่อดูการเฉลี่ยพิกัด',
  }];
  const axisStep = (axis: 'x' | 'y', label: string, next: string): FormulaStep => {
    const values = members.map(point => point[axis]);
    return {
      title: `คำนวณค่าเฉลี่ยแกน ${label}`,
      example: <><p>ผลรวม {label} = {sumText(values)} <mark>{result(sum(values))}</mark></p><p>ค่าเฉลี่ย {label} = {number(sum(values))} ÷ <mark>{size}</mark> <mark>{result(center[axis])}</mark></p></>,
      reason: `นำค่า ${label} ของสมาชิกทุกจุดมารวม แล้วหารด้วย ${size} ซึ่งมาจากจำนวนสมาชิกของ${groupName} ส่วน K = ${round.groups.length} คือจำนวนกลุ่มทั้งหมด`,
      next,
    };
  };
  return [
    {
      title: 'รวบรวมสมาชิกของกลุ่ม',
      example: <><p>{groupName} มีสมาชิก <mark>{size} จุด</mark></p><p>{members.map(point => `${point.id} = ${coords(point)}`).join(' · ')}</p></>,
      reason: 'ใช้เฉพาะจุดที่ถูกจัดเข้ากลุ่มนี้ในรอบปัจจุบัน ทุกจุดมีน้ำหนักเท่ากันในการหาตำแหน่งตัวแทนของกลุ่ม',
      next: 'เฉลี่ยพิกัด X ของสมาชิกก่อน แล้วค่อยเฉลี่ยพิกัด Y',
    },
    axisStep('x', 'X', 'ใช้จำนวนสมาชิกชุดเดิมเป็นตัวหารในการหา Y เฉลี่ย'),
    axisStep('y', 'Y', 'นำค่า X เฉลี่ยและ Y เฉลี่ยมาจับเป็นพิกัดคู่เดียว'),
    {
      title: 'ย้าย Centroid ไปยังค่าเฉลี่ย',
      example: <p>{centerName} เดิม {coords(old)} → <mark>ใหม่ {coords(center)}</mark></p>,
      reason: squared(old, center) === 0 ? 'ค่าเฉลี่ยของสมาชิกตรงกับพิกัดเดิมพอดี Centroid ของกลุ่มนี้จึงอยู่ที่เดิม'
        : 'ตำแหน่งใหม่มาจากค่าเฉลี่ยของพิกัดทั้งสองแกน บนกราฟกากบาทเคลื่อนจากวงกลมโปร่งตามลูกศรไปยังพิกัดใหม่',
      next: 'ใช้ Centroid ใหม่วัดความกระชับด้วย WCSS และใช้เป็นจุดอ้างอิงสำหรับการจัดกลุ่มรอบถัดไปถ้ายังเคลื่อนที่',
    },
  ];
}

export function wcssSteps(point: Point, index: number, round: Round, updated: boolean): FormulaStep[] {
  const group = round.assigned[index];
  const centers = updated ? round.updated : round.centers;
  const center = centers[group];
  const name = `C${group + 1}`;
  const dx = center.x - point.x;
  const dy = center.y - point.y;
  const contributions = round.groups.map((members, i) => members.map(member => squared(member, centers[i])));
  const subtotal = contributions.map(sum);
  const total = updated ? round.wcss : round.wcssBefore;

  return [
    {
      title: 'เลือกจุดและ Centroid ของกลุ่ม',
      example: <p>{point.id} = {coords(point)} · <mark>{name} = {coords(center)}</mark></p>,
      reason: 'WCSS วัดว่าจุดในกลุ่มกระจายห่างจากศูนย์กลางมากแค่ไหน จึงใช้ศูนย์กลางของกลุ่มที่จุดสังกัดตามผลจัดกลุ่มของรอบนี้',
      next: 'หาผลต่างพิกัด X และ Y ของจุดกับศูนย์กลาง',
    },
    {
      title: 'หาระยะทางกำลังสองของจุด',
      example: <><p>Δx = {number(center.x)} − ({number(point.x)}) <mark>{result(dx)}</mark></p><p>Δy = {number(center.y)} − ({number(point.y)}) <mark>{result(dy)}</mark></p><p>d² = ({number(dx)})² + ({number(dy)})² <mark>{result(squared(point, center))}</mark></p></>,
      reason: 'ระยะ Euclidean คือ d ซึ่งได้หลังถอดรากที่สอง WCSS ใช้ d² จึงนำผลรวมกำลังสองของผลต่างทั้งสองแกนมารวมได้เลย',
      next: 'คำนวณ d² แบบเดียวกันกับสมาชิกทุกจุดในกลุ่ม',
    },
    {
      title: 'รวมกำลังสองของสมาชิกในกลุ่ม',
      example: <><ul className="km-formula-rank">{round.groups[group].map((member, i) => <li key={member.id}>{member.id} · d² {result(contributions[group][i])}</li>)}</ul><p>ผลรวม {name} = {sumText(contributions[group])} <mark>{result(subtotal[group])}</mark></p></>,
      reason: 'สมาชิกแต่ละจุดเพิ่มค่า d² ของตัวเองให้กลุ่ม จุดที่อยู่ไกล Centroid จะเพิ่มค่ามากกว่าจุดที่อยู่ใกล้',
      next: 'นำผลรวมของแต่ละกลุ่มมาบวกเพื่อหา WCSS ของชุดข้อมูล',
    },
    {
      title: 'รวมทุกกลุ่มเป็น WCSS',
      example: <><ul className="km-formula-rank">{subtotal.map((value, i) => <li key={i}>C{i + 1} <span>{number(value)}</span></li>)}</ul><p>WCSS = {sumText(subtotal)} <mark>{result(total)}</mark></p></>,
      reason: 'เมื่อเทียบรอบของชุดข้อมูลเดียวกันที่ใช้ K เท่ากัน ค่า WCSS ที่ลดลงหมายถึงสมาชิกโดยรวมอยู่ใกล้ศูนย์กลางของตัวเองมากขึ้น กลุ่มว่างมีผลรวมเป็นศูนย์เพราะไม่มีระยะของสมาชิกให้บวก',
      next: 'ลองเปรียบเทียบกราฟก่อนและหลังอัปเดต Centroid เพื่อดูว่ากลุ่มกระชับขึ้นแค่ไหน การเลือก K ต้องพิจารณาขนาดและความหมายของกลุ่มด้วย',
    },
  ];
}
