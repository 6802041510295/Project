import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, FlaskConical, ListChecks, TrendingUp } from 'lucide-react';
import { Lab, RuleExplorer } from './Experiments';
import { Practice } from './Practice';
import { SplitExplorer } from './SplitExplorer';
import { TreeBuildDemo } from './TreeBuilder';
import { DataTable, TrainingTable, TreeDiagram } from './Visuals';
import type { TreePart } from './Visuals';
import { ExampleGallery, purchaseVisual, RuleLine } from './Walkthrough';
import { decimal, distribution, featureLabels, purchases, rankedSplits, split } from './math';
import { EntropyBasics, EntropySubstitution, WeightedEntropyExample } from './EntropyFormula';

const total = distribution(purchases);
const price = split(purchases, 'price');

function TryIt({ title, children }: { title: string; children: ReactNode }) {
  return <details className="dt-details dt-try">
    <summary><FlaskConical size={18} aria-hidden="true"/><span>{title}</span><ChevronDown className="dt-try-chevron" size={17} aria-hidden="true"/></summary>
    <div className="dt-try-body">{children}</div>
  </details>;
}

export function Definition() {
  return <>
    <div className="dt-reading">
      <p><strong>Decision Tree</strong> เรียนรู้จากตัวอย่างที่มีคำตอบกำกับ (Supervised Learning) แล้วแบ่งข้อมูลตามเงื่อนไข เวลาทำนายข้อมูลใหม่ ให้ <strong>ตอบคำถามแล้วตามกิ่งไปจนถึงคำตอบ</strong></p>
      <div className="dt-reading-grid">
        <section className="dt-box dt-type-card"><span className="dt-type-icon"><ListChecks size={21} aria-hidden="true"/></span><div><h3>การจำแนกประเภท <small>Classification</small></h3><p>ทำนายหมวดหมู่หรือสถานะ เช่น ลูกค้าจะซื้อหรือไม่ซื้อสินค้า</p></div></section>
        <section className="dt-box dt-type-card"><span className="dt-type-icon"><TrendingUp size={21} aria-hidden="true"/></span><div><h3>การถดถอย <small>Regression</small></h3><p>ทำนายค่าตัวเลขต่อเนื่อง เช่น ราคาบ้านหรืออุณหภูมิ</p></div></section>
      </div>
    </div>
    <section className="dt-reading dt-case">
      <h3>ตัวอย่าง ลูกค้าจะซื้อไหม?</h3>
      <div className="dt-facts"><span><strong>Features</strong> · ราคา โปรโมชัน ความจำเป็น</span><span><strong>Target</strong> · ซื้อหรือไม่ซื้อ</span></div>
      <p className="dt-example">ในชุดฝึก กลุ่ม <strong>ราคาถูก</strong> ซื้อทั้ง 3 คน ต้นไม้จึงทำนายว่า <strong>ซื้อ</strong> ส่วน <strong>ราคาแพง</strong> มีทั้งคนซื้อและไม่ซื้อ จึงถามเรื่องโปรโมชันต่อ</p>
      <details className="dt-details"><summary>ดูชุดข้อมูลฝึกฝนทั้ง 7 ราย</summary><TrainingTable/></details>
    </section>
    <TryIt title="ลองเดินตามต้นไม้ตัวอย่าง"><ExampleGallery/></TryIt>
  </>;
}

const treeParts = [
  { id: 'root', title: 'โหนดราก (Root Node)', description: 'คำถามแรก อยู่บนสุด เช่น ราคา' },
  { id: 'split', title: 'โหนดภายใน (Internal Node)', description: 'คำถามที่ใช้แบ่งกลุ่มย่อยต่อ เช่น มีโปรโมชันไหม' },
  { id: 'branch', title: 'กิ่ง (Branch)', description: 'เส้นที่บอกทางตามคำตอบ เช่น ถูก หรือ แพง' },
  { id: 'leaf', title: 'โหนดใบ (Leaf Node)', description: 'จุดที่หยุดถามและให้คำทำนาย เช่น ซื้อ หรือ ไม่ซื้อ' },
] as const;

export function Structure() {
  const [part, setPart] = useState<TreePart>('root');
  return <>
    <p className="dt-lead">กดชื่อส่วนประกอบ หรือกดในแผนภาพเพื่อดูว่ามันอยู่ตรงไหน</p>
    <div className="dt-lesson-pair">
      <dl className="dt-terms">
        {treeParts.map(item => <div key={item.id}><dt><button type="button" aria-pressed={part === item.id} onClick={() => setPart(item.id)}>{item.title}</button></dt><dd>{item.description}</dd></div>)}
      </dl>
      <TreeDiagram node={purchaseVisual} caption="ตัวอย่างองค์ประกอบของต้นไม้ตัดสินใจซื้อสินค้า" highlight={part} onPart={setPart}/>
    </div>
    <p className="dt-example">ตัวอย่างเส้นทาง <strong>ราคาแพง → ไม่มีโปรโมชัน → ไม่ซื้อ</strong></p>
  </>;
}

export function Entropy({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) return <><EntropyBasics/><details className="dt-details"><summary>ดูข้อมูลลูกค้าและค่า Entropy</summary>
    <TrainingTable/>
    <DataTable caption="สรุปข้อมูลก่อนแบ่ง" headers={['จำนวนลูกค้าทั้งหมด', 'ซื้อ', 'ไม่ซื้อ', 'Entropy']}
      rows={[[purchases.length, total.yes, total.no, decimal(total.entropy)]]}/>
  </details></>;
  if (step === 2) return <EntropySubstitution/>;
  return <>
    <WeightedEntropyExample/>
    <TryIt title="ลองแบ่งกลุ่มแบบอื่นแล้วเทียบผล"><SplitExplorer/></TryIt>
  </>;
}

export function Gain() {
  return <>
    <div className="dt-reading">
      <p><strong>Information Gain</strong> บอกว่าแบ่งแล้วคำตอบปนกันน้อยลงแค่ไหน ยิ่ง Gain สูง ยิ่งแบ่งได้ดี</p>
      <p className="dt-formula">Gain = Entropy ก่อนแบ่ง − Weighted Entropy หลังแบ่ง</p>
      <p><strong>แบ่งตามราคา</strong> {decimal(total.entropy)} − {decimal(price.weighted)} ≈ <strong>{decimal(price.gain)}</strong></p>
    </div>
    <DataTable caption="เปรียบเทียบคุณลักษณะจากข้อมูลโหนดเดียวกัน" headers={['คุณลักษณะ', 'Weighted Entropy', 'Information Gain']}
      rows={rankedSplits(purchases).map(item => [featureLabels[item.feature], decimal(item.weighted), decimal(item.gain)])}/>
    <p className="dt-example"><strong>เลือกราคาเป็นโหนดราก</strong> เพราะ Gain สูงสุดและ Weighted Entropy ต่ำสุด</p>
    <TryIt title="ลองแบ่งตามคุณลักษณะอื่นแล้วเทียบค่า Gain"><SplitExplorer gain/></TryIt>
  </>;
}

export function Build() {
  return <TreeBuildDemo/>;
}

export function Rules() {
  return <>
    <div className="dt-reading">
      <p><strong>หนึ่งเส้นทาง = หนึ่งกฎ</strong> เขียนเงื่อนไขหลัง <strong>IF</strong> เชื่อมด้วย <strong>AND</strong> แล้วใส่คำตอบจากใบหลัง <strong>THEN</strong></p>
      <h3>ตัวอย่างกฎที่ทำนายว่า «ซื้อ»</h3>
      <RuleLine tree={purchaseVisual} path="111"/>
      <p>เมื่อลูกค้าใหม่ตรงกับเงื่อนไข <strong>ครบทุกข้อ</strong> ให้ใช้คำตอบของกฎนั้น</p>
    </div>
    <TryIt title="ลองเดินตามกิ่งและดูทั้ง 4 กฎ"><RuleExplorer/></TryIt>
  </>;
}

export function LabLesson() {
  return <>
    <div className="dt-reading dt-case"><h3>ลองเปลี่ยนคำถามแรก</h3>
      <ol className="dt-reading-steps dt-reading-steps-wide">
        <li>กด <strong>เลือกจาก Gain สูงสุด</strong> แล้วกด <strong>เล่นเส้นทาง</strong></li>
        <li>เปลี่ยนโหนดรากเป็น <strong>โปรโมชัน</strong> ใช้ข้อมูลลูกค้าคนเดิม แล้วกดเล่นอีกครั้ง</li>
        <li>เทียบสองรอบ <strong>ถามอะไรก่อน ไปกิ่งไหน และได้คำตอบเหมือนเดิมไหม?</strong></li>
      </ol>
    </div><Lab/>
  </>;
}

export function PracticeLesson() {
  return <Practice/>;
}
