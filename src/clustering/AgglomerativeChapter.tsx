import { useState } from 'react';
import { Link } from 'react-router-dom';
import { agglomerativePath, agglomerativeSections, clusteringUnit, url } from '../model';
import type { AgglomerativeSectionId } from '../model';
import { Progress, UnitIcon } from '../Shell';
import { AgglomerativeExperiment, methods } from './Agglomerative';
import { clusterDistance, rounded } from './agglomerativeMath';
import type { Linkage } from './agglomerativeMath';

function LinkageExample() {
  const [method, setMethod] = useState<Linkage>('single');
  const formulas: Record<Linkage, string> = {
    single: 'min(8, 11, 6, 9)',
    complete: 'max(8, 11, 6, 9)',
    average: '(8 + 11 + 6 + 9) ÷ 4',
    ward: '[2 × 2 ÷ (2 + 2)] × (10.5 − 2)²',
  };
  return <section className="agg-panel">
    <h3>ลองวัดระหว่างกลุ่ม AB กับ CD</h3>
    <div className="agg-toolbar" role="group" aria-label="เลือก Linkage">
      {(Object.keys(methods) as Linkage[]).map(id => <button key={id} type="button" className={`button ${id === method ? 'primary' : 'secondary'}`} aria-pressed={id === method} onClick={() => setMethod(id)}>{methods[id][0]}</button>)}
    </div>
    <p>{methods[method][1]}</p>
    <div className="agg-groups" aria-label="ระยะของแต่ละคู่">
      <span>A–C = 8</span><span>A–D = 11</span><span>B–C = 6</span><span>B–D = 9</span>
    </div>
    <p className="agg-equation" aria-live="polite">{method === 'ward' ? 'ΔSSE' : 'ระยะระหว่างกลุ่ม'} = {formulas[method]} = <strong>{rounded(clusterDistance([0, 1], [2, 3], method))}</strong></p>
    {method === 'ward' && <p>AB และ CD มีสมาชิกกลุ่มละ 2 ราย ค่าเฉลี่ยแกน X คือ 2 และ 10.5 ตามลำดับ ส่วนค่าเฉลี่ยแกน Y เท่ากัน</p>}
  </section>;
}

const content = {
  definition: () => <>
    <p>Agglomerative Clustering คือการจัดกลุ่มแบบลำดับชั้นโดยไม่มีป้ายกำกับ เริ่มจากข้อมูลแต่ละจุดเป็นหนึ่งกลุ่ม แล้วค่อย ๆ รวมกลุ่มเข้าด้วยกัน จึงเลือกจำนวนกลุ่มได้หลังเห็นลำดับการรวม</p>
    <div className="agg-grid">
      <div className="agg-box"><h3>Agglomerative · ล่างขึ้นบน</h3><p>A | B | C | D → AB | CD → ABCD</p><p>เริ่มจากจุดเดี่ยวแล้วรวมขึ้นเป็นกลุ่มใหญ่</p></div>
      <div className="agg-box"><h3>Divisive · บนลงล่าง</h3><p>ABCD → AB | CD → A | B | C | D</p><p>เริ่มจากกลุ่มใหญ่แล้วแบ่งลงเป็นกลุ่มย่อย</p></div>
    </div>
    <Link className="button secondary" to="/quiz/pre/4/4.4.2">แบบทดสอบก่อนเรียน</Link>
  </>,
  principle: () => <>
    <p>ในแต่ละรอบ ให้เปรียบเทียบคู่กลุ่มที่ยังเหลือ แล้วรวมคู่ที่มีค่าวัดต่ำที่สุด เมื่อเกิดกลุ่มใหม่ ใช้เกณฑ์ Linkage ที่เลือกคำนวณระยะใหม่เพื่อทำรอบถัดไป</p>
    <div className="agg-panel"><h3>ตัวอย่างลูกค้า A–D</h3><p>เริ่มจาก A, B, C และ D แยกกัน คู่ A กับ B อยู่ใกล้กันที่สุดที่ระยะ 2 จึงรวมเป็น AB จากนั้นต้องวัดระยะของ AB ถึง C และ D ใหม่</p><div className="agg-groups"><span>A</span><span>B</span><span>C</span><span>D</span><strong>→</strong><span>AB</span><span>C</span><span>D</span></div></div>
  </>,
  distance: () => <>
    <p>วัดระยะยูคลิดของแต่ละคู่ แล้วใส่ผลลงในตาราง แถวและคอลัมน์เป็นข้อมูลชุดเดียวกัน ค่าบนแนวทแยงเป็น 0 และระยะ A ถึง B เท่ากับ B ถึง A</p>
    <AgglomerativeExperiment view="distance"/>
  </>,
  linkage: () => <>
    <p>กลุ่มที่มีหลายจุดต้องมีเกณฑ์เปรียบเทียบ ลองสลับเกณฑ์กับกลุ่มเดิมเพื่อดูว่าทำไมค่าระหว่างกลุ่มจึงเปลี่ยน</p>
    <LinkageExample/>
  </>,
  lab: () => <>
    <p>เริ่มจากจุดเดี่ยว → คำนวณระยะ → รวมคู่ที่มีค่าต่ำสุด → อัปเดตตาราง → ทำซ้ำจนเหลือกลุ่มเดียว ลองกดรวมทีละรอบแล้วสังเกตสีของสมาชิกและค่าที่ไฮไลต์</p>
    <AgglomerativeExperiment view="lab"/>
  </>,
  dendrogram: () => <>
    <p>แกนนอนแสดงรายการข้อมูล แกนตั้งแสดงระดับที่รวมกลุ่ม กดเลือกรอบแล้วดูว่าเส้นแนวนอนเชื่อมคู่ใดและอยู่ที่ความสูงเท่าไร</p>
    <AgglomerativeExperiment view="dendrogram"/>
  </>,
  cut: () => <>
    <p>มองหาช่องว่างกว้างระหว่างระดับการรวม แล้วลากเส้นตัดในช่องนั้น จำนวนกิ่งแนวตั้งที่เส้นตัดผ่านคือ K ส่วนสมาชิกดูจากกิ่งที่เชื่อมกันใต้เส้นตัด</p>
    <p>ในตัวอย่าง Single Linkage ช่องว่างระหว่าง 3 กับ 6 กว้างที่สุดเมื่อเทียบระดับการรวมที่ติดกัน ลองตัดที่ 4 จะเห็น 2 กลุ่ม คือ AB และ CD</p>
    <AgglomerativeExperiment view="cut"/>
  </>,
  limitations: () => <>
    <div className="agg-grid">
      <div className="agg-box"><h3>ข้อดี</h3><ul><li>เลือก K ภายหลังได้</li><li>ดูประวัติการรวมกลุ่มจากเดนโดรแกรมได้</li><li>เลือก Linkage ให้เหมาะกับรูปทรงข้อมูลได้</li></ul></div>
      <div className="agg-box"><h3>ข้อจำกัด</h3><ul><li>ตารางระยะทางใช้พื้นที่และเวลามากขึ้นเมื่อข้อมูลเพิ่ม</li><li>อัลกอริทึมไม่แยกกลุ่มที่รวมแล้ว หากข้อมูลผิดปกติทำให้รวมผิดในรอบต้น ผลอาจส่งต่อไปยังรอบถัดไป</li></ul></div>
    </div>
    <Link className="button primary" to="/quiz/post/4/4.4.2">แบบทดสอบหลังเรียน</Link>
  </>,
} satisfies Record<AgglomerativeSectionId, () => React.JSX.Element>;

export function AgglomerativeChapter({ section }: { section: AgglomerativeSectionId }) {
  const index = agglomerativeSections.findIndex(item => item.id === section);
  const previous = agglomerativeSections[index - 1];
  const next = agglomerativeSections[index + 1];
  const Content = content[section];
  return <>
    <header className="lesson-banner km-lesson-banner">
      <div className="lesson-banner-inner"><div className="lesson-heading">
        <span className="lesson-number">หน่วยที่ 4 · การจัดกลุ่มข้อมูล</span><h1>Agglomerative Clustering</h1>
      </div><div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={clusteringUnit}/></div></div>
      <div className="lesson-banner-bottom"><div className="lesson-progress">
        <span>หัวข้อ {index + 1} จาก {agglomerativeSections.length}</span>
        <Progress label="ตำแหน่งหัวข้อ Agglomerative Clustering" value={(index + 1) / agglomerativeSections.length * 100}/>
      </div><Link className="button secondary" to={url('lessons', clusteringUnit)}>กลับหน่วยที่ 4</Link></div>
    </header>
    <article className="panel lesson-section km-block km-topic-article" aria-labelledby="agg-current-title">
      <div className="topic-heading"><span className="topic-index">{String(index + 1).padStart(2, '0')}</span><h2 id="agg-current-title">{agglomerativeSections[index].title}</h2></div>
      <div className="agg-lesson"><Content key={section}/></div>
    </article>
    <nav className="lesson-navigation km-topic-actions" aria-label="เปลี่ยนหัวข้อ Agglomerative">
      {previous ? <Link className="button secondary" to={agglomerativePath(previous.id)}>หัวข้อก่อนหน้า</Link> : <button className="button secondary" type="button" disabled>หัวข้อก่อนหน้า</button>}
      {next ? <Link className="button primary" to={agglomerativePath(next.id)}>หัวข้อถัดไป</Link> : <Link className="button secondary" to={agglomerativePath()}>กลับไปต้นบท</Link>}
    </nav>
  </>;
}
