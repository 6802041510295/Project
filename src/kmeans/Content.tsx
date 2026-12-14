import { Applications } from './Applications';
import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { Scatter } from './Charts';
import { colors, coords, data, final, format } from './math';

function Figure({ children, caption }: { children: ReactNode; caption: string }) {
  return <figure className="km-figure">{children}<figcaption>{caption}</figcaption></figure>;
}

function Definition() {
  return <>
    <p>K-Means Clustering คืออัลกอริทึมที่แบ่งข้อมูลออกเป็น K กลุ่มตามความใกล้กับจุดศูนย์กลางของกลุ่ม แล้วใช้ค่าเฉลี่ยของสมาชิกเพื่อหาจุดศูนย์กลางใหม่</p>
    <div className="km-card-grid km-three">
      <article className="km-card"><h3>K · จำนวนกลุ่ม</h3><p>กำหนดก่อนเริ่ม เช่น K = 3 หมายถึงต้องการแบ่งข้อมูลเป็น 3 กลุ่ม</p></article>
      <article className="km-card"><h3>Means · ค่าเฉลี่ย</h3><p>เฉลี่ยพิกัดแต่ละแกนของสมาชิกในกลุ่มเพื่อหาพิกัดศูนย์กลาง ตัวอย่างเช่น เฉลี่ยค่า x แยกจากค่า y</p></article>
      <article className="km-card"><h3>Centroid · จุดศูนย์กลาง</h3><p>จุดที่ใช้แทนกลุ่ม ซึ่งอาจอยู่ระหว่างสมาชิกและไม่จำเป็นต้องตรงกับจุดข้อมูลเดิม</p></article>
    </div>
    <Figure caption="ตัวอย่าง K = 3 · สีแสดงกลุ่มของแต่ละจุด กากบาทแสดง Centroid">
      <Scatter label="สามกลุ่ม A ถึง C, D ถึง F และ G ถึง I" points={data} centers={final.updated} groups={final.assigned}/>
    </Figure>
  </>;
}

function Principle() {
  const [pointIndex, setPointIndex] = useState(0);
  const point = data[pointIndex];
  const round = final;
  const selected = round.assigned[pointIndex];

  return <>
    <p>ระบบคำนวณระยะทางจากแต่ละจุดถึง Centroid ทุกตัว แล้วให้จุดนั้นอยู่ในกลุ่มของ Centroid ที่ใกล้ที่สุด เมื่อสมาชิกในกลุ่มเปลี่ยน ค่าเฉลี่ยของสมาชิกและตำแหน่ง Centroid ก็อาจเปลี่ยนตาม</p>
    <div className="km-card-grid km-two">
      <Figure caption="Before · จุด A–I ก่อนจัดกลุ่ม"><Scatter label="จุด A ถึง I ก่อนจัดกลุ่ม" points={data}/></Figure>
      <Figure caption="After · เลือกจุด A–I เพื่อเปรียบเทียบระยะถึงศูนย์กลาง">
        <Scatter label="ผลหลังจัดกลุ่ม กดเลือกจุดเพื่อดูระยะทาง" points={data} centers={round.centers} groups={round.assigned} selected={pointIndex} onSelect={setPointIndex} showDistances/>
      </Figure>
    </div>
    <div className="km-calculation" aria-live="polite">
      <h3>จุด {point.id} {coords(point)}</h3>
      <p>{round.distances[pointIndex].map((distance, i) => `ระยะถึง C${i + 1} ≈ ${format(distance)} หน่วย`).join(' · ')}</p>
      <p><strong>อยู่ในกลุ่ม C{selected + 1}</strong> เพราะระยะจากจุด {point.id} ถึง C{selected + 1} สั้นที่สุด จึงใช้สีของกลุ่มนี้บนกราฟ</p>
    </div>
  </>;
}

const Process = lazy(() => import('./Process'));

function ProcessArticle() {
  return <Suspense fallback={<p role="status">กำลังเปิดขั้นตอนการทำงาน…</p>}><Process/></Suspense>;
}

function Limitations() {
  return <div className="km-card-grid km-two">
    <article className="km-card km-comparison">
      <h3>ข้อดี</h3>
      <ul>
        <li><strong>เข้าใจง่าย</strong> หลักการมีสองงานหลักที่ทำซ้ำ คือจัดจุดเข้ากลุ่มที่ใกล้ที่สุดและเฉลี่ยพิกัดสมาชิก</li>
        <li><strong>มักประมวลผลได้เร็ว</strong> เหมาะเป็นตัวเลือกแรกสำหรับข้อมูลจำนวนมากเมื่อ K และจำนวนรอบไม่สูง</li>
      </ul>
      <p>ตัวอย่าง · แบ่งลูกค้าจากอายุและยอดใช้จ่ายต่อปีเป็น 3 กลุ่ม แล้วใช้ค่าเฉลี่ยของแต่ละกลุ่มอธิบายลักษณะลูกค้า</p>
    </article>
    <article className="km-card km-comparison">
      <h3>ข้อจำกัด</h3>
      <ul>
        <li><strong>ต้องเลือก K ก่อนรัน</strong> หากกำหนด K = 2 ระบบจะพยายามแบ่งเป็น 2 กลุ่ม แม้ข้อมูลจะมี 3 กลุ่มชัดเจน</li>
        <li><strong>อ่อนไหวต่อค่าผิดปกติ</strong> พิกัด x ของกลุ่มที่มีค่า 2, 3, 4 เฉลี่ยได้ 3 หากเพิ่มจุดที่ x = 30 ค่าเฉลี่ยจะขยับเป็น 9.75</li>
        <li><strong>เหมาะกับกลุ่มที่ค่อนข้างกระชับ</strong> ถ้าข้อมูลเป็นเสี้ยววงเดือนสองวงซ้อนกัน หรือกลุ่มหนึ่งกระจายกว้างกว่าอีกกลุ่มมาก การใช้จุดศูนย์กลางอาจแบ่งกลุ่มคลาดเคลื่อน</li>
      </ul>
    </article>
  </div>;
}

export const kmeansArticles = { applications: Applications, definition: Definition, principle: Principle, steps: ProcessArticle, limitations: Limitations };
