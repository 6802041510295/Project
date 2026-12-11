import { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Scatter } from './Charts';
import { ProcessFormula } from './ProcessFormula';
import { coords, data, example, final, initial } from './math';
import './process.css';

const stages = [
  {
    title: 'Initialize Centroids',
    reference: 'หัวข้อ 3.3.1 · หน้า 3',
    detail: 'ผู้ใช้กำหนด K ซึ่งเป็นจำนวนกลุ่มที่ต้องการ จากนั้นระบบสร้าง Centroid จำนวน K จุดและสุ่มตำแหน่งเริ่มต้นบนพื้นที่พิกัดข้อมูล ตัวอย่าง A–I บนหน้านี้ใช้ K = 3 และกำหนดตำแหน่งเริ่มต้นไว้เพื่อให้ติดตามได้ง่าย',
    caption: 'กากบาททั้ง 3 แสดงตำแหน่ง Centroid เริ่มต้น',
  },
  {
    title: 'Assignment Step',
    reference: 'หัวข้อ 2.1 และ 3.3.2 · หน้า 2–3',
    detail: 'วัดระยะเส้นตรงจากจุดข้อมูลแต่ละจุดไปยัง Centroid ทุกตัว ในขั้นนี้ให้ใช้จุดข้อมูลเป็นพิกัดแรกและ Centroid เป็นพิกัดที่สอง',
    caption: 'เส้นประเชื่อมจุด B ไปยัง Centroid ทั้ง 3 ตัว สีของจุดแสดงกลุ่มที่เลือกจากระยะทางในรอบแรก',
  },
  {
    title: 'Update Centroids',
    reference: 'หัวข้อ 3.3.3 · หน้า 4',
    detail: 'เมื่อจัดข้อมูลครบทุกจุดแล้ว ให้นำพิกัดของสมาชิกในแต่ละกลุ่มมาหาค่าเฉลี่ย จากนั้นย้าย Centroid เดิมไปยังตำแหน่งค่าเฉลี่ยของกลุ่มนั้น',
    caption: 'วงกลมโปร่งแสดงตำแหน่งเดิม ลูกศรชี้ไปยังกากบาทที่เป็นตำแหน่งใหม่',
  },
  {
    title: 'Convergence',
    reference: 'หัวข้อ 3.3.4 · หน้า 4',
    detail: 'เมื่อตำแหน่ง Centroid เปลี่ยน ระยะจากจุดข้อมูลถึง Centroid ก็เปลี่ยนตาม ให้ย้อนกลับไปจัดกลุ่มตามระยะล่าสุด (ขั้น 2) แล้วคำนวณ Centroid ใหม่ (ขั้น 3) ระบบหยุดเมื่อ Centroid ทุกตัวไม่เคลื่อนที่ หรือเคลื่อนที่น้อยจนถึงเกณฑ์ที่กำหนด',
  },
] as const;

function ConvergenceComparison() {
  return <div className="km-process-comparison">
    <h4>เปรียบเทียบ Centroid เดิมกับใหม่ · รอบสุดท้ายของตัวอย่าง A–I</h4>
    <div className="km-card-grid km-two">
      <figure className="km-figure">
        <figcaption>ก่อนอัปเดต · Centroid เดิม</figcaption>
        <Scatter label="ตำแหน่ง Centroid ก่อนอัปเดตในรอบสุดท้าย" points={data} centers={final.centers} bounds={initial} groups={final.assigned}/>
      </figure>
      <figure className="km-figure">
        <figcaption>หลังอัปเดต · Centroid ใหม่</figcaption>
        <Scatter label="ตำแหน่ง Centroid หลังอัปเดตในรอบสุดท้าย" points={data} centers={final.updated} bounds={initial} groups={final.assigned}/>
      </figure>
    </div>
    <ul className="km-process-positions" aria-label="พิกัดเดิมและใหม่">
      {final.centers.map((center, i) => <li key={i}><strong>C{i + 1}</strong> {coords(center)} → {coords(final.updated[i])}</li>)}
    </ul>
    <p>ในรอบสุดท้ายพิกัดก่อนและหลังอัปเดตตรงกันทุกกลุ่ม ตัวอย่างนี้จึงหยุดที่รอบ {example.length}</p>
  </div>;
}

export default function Process() {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const stage = stages[active];
  const first = example[0];

  return <>
    <ol className="km-flow" aria-label="สี่ขั้นตอนของ K-Means">{stages.map(({ title }, i) => <li key={title}>
      <button type="button" aria-pressed={active === i} onClick={() => setActive(i)}><b>{i + 1}</b>{title}</button>
      {i + 1 < stages.length && <ArrowDown size={16} className="km-flow-arrow" aria-hidden="true"/>}
    </li>)}</ol>
    <div className={active === 3 ? 'km-process-grid km-process-full' : 'km-process-grid'}>
      <motion.div className="km-card km-process-stage" key={active} initial={reduceMotion ? false : { opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }}>
        <h3>{stage.title}</h3>
        <p className="km-process-reference">{stage.reference}</p>
        <p>{stage.detail}</p>
        {active === 1 && <>
          <ProcessFormula kind="distance"/>
          <p>เปรียบเทียบระยะจากจุดเดิมไปยัง Centroid ทุกตัว แล้วจัดจุดนั้นเข้ากลุ่มของ Centroid ที่ใกล้ที่สุด ในตัวอย่าง จุด B อยู่ใกล้ C{first.assigned[1] + 1} ที่สุด</p>
        </>}
        {active === 2 && <ProcessFormula kind="mean"/>}
      </motion.div>
      {'caption' in stage ? <figure className="km-figure">
        <Scatter label={stage.caption} points={data} centers={active === 2 ? first.updated : first.centers}
          bounds={initial} groups={active === 0 ? undefined : first.assigned} previous={active === 2 ? first.centers : undefined}
          selected={active === 1 ? 1 : undefined} showDistances={active === 1}/>
        <figcaption>{stage.caption}</figcaption>
      </figure> : <ConvergenceComparison/>}
    </div>
    <details className="km-checkpoint">
      <summary>ถ้าอัปเดต Centroid แล้วจุดศูนย์กลางยังขยับเกินเกณฑ์ ต้องย้อนกลับไปขั้นใด?</summary>
      <p>ย้อนกลับไปขั้น Assignment เพื่อคำนวณระยะจากตำแหน่งใหม่ ตามด้วย Update อีกครั้ง</p>
    </details>
    <p className="km-small">แหล่งอ้างอิง · ใบเนื้อหาแนวคิดการจัดกลุ่มข้อมูลแบบไม่มีผู้สอน สมการที่ 2-1 และหัวข้อ 3.3.1–3.3.4 หน้า 2–4</p>
  </>;
}
