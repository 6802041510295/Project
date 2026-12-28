import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { TreeBuilder } from './TreeBuilder';
import { factsFor, Walk } from './Walkthrough';
import { DataTable, purchaseDiagram, purchasePath, TrainingTable } from './Visuals';
import { MathLine } from './EntropyFormula';
import { buildTree, decimal, distribution, featureValues, purchases, split } from './math';
import type { Inputs, TrainingRow } from './math';

const titles = ['แยกคนซื้อ / ไม่ซื้อ', 'คำนวณค่า', 'สร้างต้นไม้', 'ลองทำนาย'];

function Sorting({ rows, onEdit, onComplete, onReset }: {
  rows: readonly TrainingRow[];
  onEdit: (id: number, change: Partial<Omit<TrainingRow, 'id'>>) => void;
  onComplete: () => void;
  onReset: () => void;
}) {
  const [assigned, setAssigned] = useState<Partial<Record<number, string>>>({});
  const [checked, setChecked] = useState(false);
  const count = rows.filter(row => assigned[row.id]).length;
  const correct = rows.filter(row => assigned[row.id] === String(Number(row.buys))).length;

  return <section className="dt-box">
    <h3>แยกคนซื้อกับคนไม่ซื้อก่อน</h3>
    <p>อ่านช่อง <strong>ซื้อสินค้า?</strong> แล้วเลือกกลุ่มในช่อง <strong>แยกคำตอบ</strong> ให้ครบ จากนั้นกด <strong>ตรวจการแยกกลุ่ม</strong> ถ้าอยากลองข้อมูลอื่น แก้ค่าในตารางได้เลย</p>
    <TrainingTable rows={rows} onEdit={(id, change) => {
      setAssigned({ ...assigned, [id]: undefined });
      setChecked(false);
      onEdit(id, change);
    }} assignment={row => <select aria-label={'กลุ่มคำตอบ ลูกค้า ' + row.id} value={assigned[row.id] ?? ''}
      aria-invalid={checked && assigned[row.id] !== String(Number(row.buys)) || undefined}
      onChange={event => { setAssigned({ ...assigned, [row.id]: event.target.value }); setChecked(false); onReset(); }}>
      <option value="">เลือกกลุ่ม</option><option value="1">ซื้อ</option><option value="0">ไม่ซื้อ</option>
    </select>}/>
    <div className="dt-toolbar">
      <span role="status">{checked ? 'แยกถูก ' + correct + ' จาก ' + rows.length + ' คน' : 'แยกแล้ว ' + count + ' จาก ' + rows.length + ' คน'}</span>
      <button className="button primary" type="button" disabled={count !== rows.length}
        onClick={() => { setChecked(true); if (correct === rows.length) onComplete(); }}>ตรวจการแยกกลุ่ม</button>
    </div>
  </section>;
}

function Calculation({ rows, onComplete, onReset }: {
  rows: readonly TrainingRow[]; onComplete: () => void; onReset: () => void;
}) {
  const [values, setValues] = useState(['', '', '']);
  const [checked, setChecked] = useState(false);
  const price = split(rows, 'price');
  const parent = distribution(rows);
  const questions = [
    { title: 'Entropy ก่อนแบ่ง', value: parent.entropy, formula: 'H=-(p_{\\text{yes}}\\log_2 p_{\\text{yes}}+p_{\\text{no}}\\log_2 p_{\\text{no}})', instruction: 'แทนสัดส่วนคนซื้อ ' + parent.yes + '/' + rows.length + ' กับคนไม่ซื้อ ' + parent.no + '/' + rows.length + ' ถ้าสัดส่วนเป็น 0 ให้นับส่วนนั้นเป็น 0' },
    { title: 'Weighted Entropy ของราคา', value: price.weighted, formula: '\\frac{' + price.groups[0].members.length + '}{' + rows.length + '}H_{\\text{cheap}}+\\frac{' + price.groups[1].members.length + '}{' + rows.length + '}H_{\\text{expensive}}', instruction: 'หา H ของกลุ่มถูก (cheap) และกลุ่มแพง (expensive) แล้วคูณด้วยน้ำหนักในสูตร กลุ่มที่ไม่มีข้อมูลให้นับเป็น 0' },
    { title: 'Information Gain ของราคา', value: price.gain, formula: 'IG=H_{\\text{before}}-H_{\\text{weighted}}', instruction: 'เอาคำตอบข้อ 1 ลบคำตอบข้อ 2' },
  ];
  const correct = questions.map(({ value }, i) => values[i].trim() !== '' && Math.abs(Number(values[i]) - Number(decimal(value))) < .00005);

  function check(event: FormEvent) {
    event.preventDefault(); setChecked(true);
    if (correct.every(Boolean)) onComplete();
  }

  return <form className="dt-box" onSubmit={check}>
    <h3>ใช้ข้อมูลที่แยกไว้แทนค่าในสูตร</h3>
    <p className="dt-muted">กรอกคำตอบเป็นทศนิยม 4 ตำแหน่ง แล้วกด <strong>ตรวจการคำนวณ</strong></p>
    <DataTable caption="จำนวนคนก่อนและหลังแบ่งตามราคา" headers={['กลุ่ม', 'ซื้อ', 'ไม่ซื้อ']} rows={[
      ['ทั้งหมด', parent.yes, parent.no],
      ...price.groups.map(group => ['ราคา' + featureValues.price[group.value], group.yes, group.no]),
    ]}/>
    {questions.map((question, i) => <div className="dt-calculation-row" key={question.title}>
      <h4>{i + 1}. {question.title}</h4>
      <p className="dt-formula"><MathLine equation={question.formula}/></p>
      <p>{question.instruction}</p>
      {i === 0 && <details className="dt-details"><summary>ดูตัวอย่างแทนค่าจากโจทย์สั้น ๆ</summary>
        <p>ถ้าซื้อ 1 คนและไม่ซื้อ 1 คน ทั้งสองสัดส่วนคือ 1/2</p>
        <MathLine equation={'H=-(\\tfrac12\\log_2\\tfrac12+\\tfrac12\\log_2\\tfrac12)=1'}/>
      </details>}
      <label>{question.title}<input type="number" inputMode="decimal" step="any" required value={values[i]}
        aria-invalid={checked && !correct[i] || undefined} onChange={event => { setChecked(false); onReset(); setValues(values.map((previous, j) => i === j ? event.target.value : previous)); }}/></label>
      {checked && <span className={correct[i] ? 'dt-success' : 'dt-retry'}>{correct[i] ? 'ถูกต้อง' : 'ลองอีกครั้ง'}</span>}
    </div>)}
    <div className="dt-toolbar"><span role="status">{checked && 'ถูก ' + correct.filter(Boolean).length + ' จาก 3 ข้อ'}</span>
      <button type="submit" className="button primary">ตรวจการคำนวณ</button></div>
  </form>;
}

const scenarios: readonly { label: string; input: Inputs }[] = [
  { label: 'ลูกค้า 1 · สมุดจด', input: { price: 0, promotion: 0, need: 1 } },
  { label: 'ลูกค้า 2 · จอเสริม', input: { price: 1, promotion: 0, need: 1 } },
  { label: 'ลูกค้า 3 · หูฟัง', input: { price: 1, promotion: 1, need: 0 } },
  { label: 'ลูกค้า 4 · แล็ปท็อป', input: { price: 1, promotion: 1, need: 1 } },
];

function Prediction({ rows, onComplete }: { rows: readonly TrainingRow[]; onComplete: () => void }) {
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState<number[]>([]);
  const { label, input } = scenarios[index];
  const tree = buildTree(rows);
  return <>
    <p className="dt-muted">เลือกลูกค้าทีละคน อ่านข้อมูลบนการ์ด แล้วกดกิ่งที่ตรงกันจนเห็นคำทำนาย ทำให้ครบทั้ง 4 คน</p>
    <div className="dt-toolbar"><div className="dt-controls" role="group" aria-label="เลือกลูกค้าที่ต้องทำนาย">
      {scenarios.map((item, i) => <button key={item.label} className="button secondary" type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
        ลูกค้า {i + 1}{solved.includes(i) && <Check size={15}/>}</button>)}
    </div><span role="status">ถึงโหนดใบแล้ว {solved.length} / {scenarios.length} ราย</span></div>
    <Walk key={index} tree={purchaseDiagram(tree)} expected={purchasePath(tree, input)} caseLabel={label}
      facts={factsFor(input)} caption="เลือกกิ่งที่ตรงกับข้อมูลลูกค้า" mode="challenge" onReached={() => {
        const next = solved.includes(index) ? solved : [...solved, index];
        setSolved(next);
        if (next.length === scenarios.length) onComplete();
      }}/>
  </>;
}

function PracticeRounds() {
  const [stage, setStage] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [rows, setRows] = useState(purchases);
  const [revision, setRevision] = useState(0);
  const [predictionRevision, setPredictionRevision] = useState(0);
  const finish = (index: number) => setCompleted(current => current.includes(index) ? current : [...current, index]);
  const invalidate = (step: number) => setCompleted(current => current.filter(index => index < step));
  return <>
    <div className="dt-stepper" role="group" aria-label="ลำดับแบบฝึกหัด">
      {titles.map((title, i) => <button type="button" key={title} aria-current={i === stage ? 'step' : undefined}
        disabled={i > 0 && !completed.includes(i - 1)} onClick={() => setStage(i)}>{i + 1}. {title}{completed.includes(i) && <Check size={17}/>}</button>)}
    </div>
    <div hidden={stage !== 0}><Sorting rows={rows} onComplete={() => finish(0)} onReset={() => invalidate(0)} onEdit={(id, change) => {
      setRows(current => current.map(row => row.id === id ? { ...row, ...change } : row));
      setRevision(current => current + 1);
      invalidate(0);
    }}/></div>
    <div hidden={stage !== 1}><Calculation key={revision} rows={rows} onComplete={() => finish(1)} onReset={() => invalidate(1)}/></div>
    <div hidden={stage !== 2}><TreeBuilder key={revision} rows={rows} challenge onFinished={() => finish(2)} onReset={() => {
      invalidate(2); setPredictionRevision(current => current + 1);
    }}/></div>
    <div hidden={stage !== 3}><Prediction key={`${revision}-${predictionRevision}`} rows={rows} onComplete={() => finish(3)}/></div>
    {completed.length === titles.length && <p className="dt-total" role="status"><Check size={18}/> ทำแบบฝึกหัดครบทั้ง 4 ขั้นแล้ว</p>}
    <div className="dt-toolbar">
      <button className="button secondary" type="button" disabled={!stage} onClick={() => setStage(stage - 1)}><ChevronLeft size={17}/> ย้อนขั้น</button>
      {stage < titles.length - 1 && <button className="button primary" type="button" disabled={!completed.includes(stage)} onClick={() => setStage(stage + 1)}>
        {titles[stage + 1]}<ChevronRight size={17}/></button>}
    </div>
  </>;
}

export function Practice() {
  const [attempt, setAttempt] = useState(0);
  return <>
    <div className="dt-controls"><button className="button secondary" type="button" onClick={() => setAttempt(attempt + 1)}><RotateCcw size={16}/> เริ่มฝึกใหม่</button></div>
    <PracticeRounds key={attempt}/>
  </>;
}
