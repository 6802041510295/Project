import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCourseHistory } from '../account/LearningSession';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { classificationUnit, knnPath, knnSections, url } from '../model';
import type { KnnSectionId } from '../model';
import { Progress, UnitIcon } from '../Shell';
import { animals, classify, fruits, outcome, sports } from './data';
import { DatasetTable, Demo, euclideanFormula, Lab, Replacement } from './Explorer';
import { Practice } from './Practice';

function Definition() {
  return <div className="dt-reading">
    <p><strong>K-Nearest Neighbors (K-NN)</strong> ใช้ข้อมูลฝึกที่รู้คลาสแล้วทำนายข้อมูลใหม่ เลือก <strong>k รายการที่ใกล้ที่สุด</strong> แล้วให้แต่ละรายการโหวต 1 เสียง</p>
    <ol className="dt-reading-steps dt-reading-steps-wide"><li>วัดระยะถึงข้อมูลฝึกทุกแถว</li><li>เลือก k แถวที่ใกล้ที่สุด</li><li>นับเสียงแล้วเลือกคลาสที่ได้มากที่สุด</li></ol>
    <p className="dt-example">สัตว์ปริศนามีลำตัว <strong>20 ซม.</strong> และหาง <strong>10 ซม.</strong> เมื่อ k = 3 เพื่อนบ้านเป็น A, B, B จึงทำนายว่าเป็น <strong>B</strong></p>
    <DatasetTable dataset={animals}/>
  </div>;
}

function Components() {
  return <>
    <DataTable caption="องค์ประกอบของ K-NN" headers={['องค์ประกอบ', 'ใช้ทำอะไร', 'ตัวอย่าง'] } rows={[
      ['ข้อมูลฝึก', 'เก็บตัวอย่างที่รู้คลาสแล้ว', 'สัตว์ 5 ตัว คลาส A หรือ B'], ['คุณลักษณะ', 'ใช้วัดความใกล้', 'ลำตัวและหางเป็นเซนติเมตร'],
      ['คลาสเป้าหมาย', 'คำตอบที่ต้องทำนาย', 'A หรือ B'], ['ข้อมูลใหม่', 'มีพิกัด แต่ยังไม่รู้คลาส', 'สัตว์ปริศนา (20,10)'],
      ['ค่า k', 'จำนวนเพื่อนบ้านที่โหวต', 'k = 3 เลือก 3 ตัว'], ['วิธีวัดระยะ', 'บอกว่าข้อมูลสองรายการห่างกันเท่าไร', 'ระยะยูคลิด'],
      ['การโหวต', 'ให้หนึ่งเสียงต่อเพื่อนบ้านที่เลือก', 'A 1 เสียง, B 2 เสียง → B'],
    ]}/>
    <p>ถ้าข้อมูลมีคำตอบสองแบบ ให้ใช้รหัส <strong>0 และ 1</strong> แบบเดียวกันทั้งข้อมูลฝึกและข้อมูลใหม่</p>
    <DataTable caption="รหัสพิกัดของผลไม้" headers={['คุณลักษณะ', '0', '1']} rows={[
      ['กินได้ทั้งเปลือกไหม', 'ต้องปอกเปลือก', 'กินได้ทั้งเปลือก'], ['มีเมล็ดไหม', 'ไม่พบเมล็ด', 'มีเมล็ด'],
    ]}/>
    <DatasetTable dataset={fruits}/>
  </>;
}

function Distance() {
  return <>
    <p><strong>ระยะยูคลิด</strong> คือระยะเส้นตรงระหว่างสองจุด ยิ่งระยะน้อยยิ่งใกล้กัน</p>
    <p className="dt-math-equation"><MathLine equation={euclideanFormula}/></p>
    <DataTable caption="ตัวแปรในสูตร" headers={['ตัวแปร', 'ความหมาย']} rows={[
      ['d(p,q)', 'ระยะจากข้อมูลใหม่ p ไปยังข้อมูลฝึก q'], ['p₁, q₁', 'ค่าบนแกน X ของทั้งสองรายการ เช่น ความยาวลำตัว'], ['p₂, q₂', 'ค่าบนแกน Y ของทั้งสองรายการ เช่น ความยาวหาง'],
    ]}/>
    <details className="dt-details"><summary>สูตรสำหรับข้อมูลมากกว่า 2 คุณลักษณะ</summary><p><MathLine equation={'d(p,q)=\\sqrt{\\sum_{i=1}^{n}(p_i-q_i)^2}'}/></p><p>n คือจำนวนคุณลักษณะ และ Σ คือบวกผลต่างที่ยกกำลังสองของทุกคู่</p></details>
    <div className="dt-reading-grid">
      <section className="dt-box"><h3>ตัวอย่างสัตว์</h3><p>สัตว์ปริศนา (20,10) เทียบกับตัวอย่าง 2 (21,11)</p><Replacement query={animals.query} values={animals.rows[1].values} unit={animals.unit}/></section>
      <section className="dt-box"><h3>ตัวอย่างผลไม้</h3><p>ผลไม้ X (1,1) เทียบกับมะละกอตัวอย่าง 3 (0,1)</p><Replacement query={fruits.query} values={fruits.rows[2].values} unit={fruits.unit}/></section>
    </div>
    <details className="dt-details"><summary>ดูตัวอย่างกีฬา X จากใบเนื้อหา</summary><DatasetTable dataset={sports}/>
      <p>กีฬา X (0,1) เทียบกับกิจกรรมที่ 1 (1,0)</p><Replacement query={sports.query} values={sports.rows[0].values} unit={sports.unit}/></details>
  </>;
}

function Effect() {
  return <>
    <p>เมื่อพิกัดเดิม ระยะและลำดับเดิม <strong>เปลี่ยน k คือเปลี่ยนจำนวนคนที่ได้โหวต</strong></p>
    <DataTable caption="สัตว์ปริศนา (20,10) เมื่อเปลี่ยน k" headers={['k', 'ตัวอย่างที่เลือก', 'A', 'B', 'ผลทำนาย']}
      rows={[1, 3, 5].map(k => { const result = classify(animals, k); return [k, result.neighbors.map(row => row.id).join(', '), ...result.counts.map(item => item.count), outcome(result.winners)]; })}/>
    <div className="dt-reading-grid"><section className="dt-box"><h3>k น้อย</h3><p>ตัวอย่างใกล้สุดที่ผิดปกติอาจเปลี่ยนผลได้ง่าย</p></section><section className="dt-box"><h3>k มาก</h3><p>อาจรวมตัวอย่างที่ไกล และให้คลาสที่มีตัวอย่างเยอะมีอิทธิพลมากขึ้น</p></section></div>
    <p className="dt-example">ค่า k คี่ก็เสมอได้ถ้ามีหลายคลาส เช่น ผลไม้ X เมื่อ k = 5 แอปเปิล 2 กล้วย 2 มะละกอ 1</p>
    <details className="dt-details"><summary>ดูว่า k เปลี่ยนผลของกีฬา X อย่างไร</summary><DataTable caption="ผลของค่า k ต่อกีฬา X" headers={['k', 'เพื่อนบ้าน', 'ผลทำนาย']}
      rows={[1, 3, 5].map(k => { const result = classify(sports, k); return [k, result.neighbors.map(row => row.id).join(', '), outcome(result.winners)]; })}/></details>
  </>;
}

const sections = { definition: Definition, components: Components, distance: Distance, steps: Demo, effect: Effect, lab: Lab, practice: Practice };

export function KnnLesson({ section }: { section: KnnSectionId }) {
  const index = knnSections.findIndex(item => item.id === section);
  const history = useCourseHistory();
  const visited = knnSections.filter(item => item.id === section || history.includes(knnPath(item.id))).length;
  const previous = knnSections[index - 1], next = knnSections[index + 1];
  const Content = sections[section];
  return <>
    <header className="lesson-banner orange dt-banner">
      <div className="lesson-banner-inner"><div className="lesson-heading"><span className="lesson-number">หน่วยที่ 3 · การจำแนกประเภทข้อมูล</span><h1>K-NN</h1><p>K-Nearest Neighbors</p></div>
        <div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={classificationUnit}/></div></div>
      <div className="lesson-banner-bottom"><div className="lesson-progress"><span>เปิดแล้ว {visited}/{knnSections.length} หัวข้อ</span>
        <Progress label="ความคืบหน้าบท K-NN" value={Math.round(100 * visited / knnSections.length)}/></div>
        <Link className="button secondary" to={url('lessons', classificationUnit)}>กลับหน่วยที่ 3</Link></div>
    </header>
    <article className="panel lesson-section dt-content" aria-labelledby="knn-title"><div className="topic-heading"><span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
      <h2 id="knn-title">{knnSections[index].title}</h2></div><Content/></article>
    <nav className="lesson-navigation" aria-label="เปลี่ยนหัวข้อ K-NN">
      <Link className="button secondary" to={previous ? knnPath(previous.id) : '/quiz/pre/3/3.4.3'}><ChevronLeft size={17}/>{previous ? 'หัวข้อก่อนหน้า' : 'แบบทดสอบก่อนเรียน'}</Link>
      <Link className="button primary" to={next ? knnPath(next.id) : '/quiz/post/3/3.4.3'}>{next ? 'หัวข้อถัดไป' : 'แบบทดสอบหลังเรียน'}<ChevronRight size={17}/></Link>
    </nav>
    <p className="dt-source">อ้างอิง · ใบเนื้อหาวิชาเหมืองข้อมูล K-Nearest Neighbors หน้า 1–8</p>
  </>;
}
