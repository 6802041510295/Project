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
    <div className="dt-note dt-practice-task">
      <h3>สิ่งที่ต้องทำ · แยกคนซื้อกับคนไม่ซื้อ</h3>
      <ol><li>ดูคอลัมน์ <strong>ซื้อสินค้า?</strong> ของลูกค้าแต่ละคน</li>
        <li>เลือก <strong>ซื้อ</strong> หรือ <strong>ไม่ซื้อ</strong> ในคอลัมน์สุดท้าย <strong>แยกคำตอบ</strong> ให้ตรงกันทั้ง {rows.length} คน</li>
        <li>กด <strong>ตรวจการแยกกลุ่ม</strong> ถ้าถูกครบแล้ว กด <strong>คำนวณค่า</strong></li></ol>
    </div>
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

function readNumber(value: string) {
  const parts = value.split('/').map(part => part.trim());
  if (parts.length > 2 || parts.some(part => !part || !Number.isFinite(Number(part)))) return NaN;
  if (parts.length === 1) return Number(parts[0]);
  return Number(parts[1]) === 0 ? NaN : Number(parts[0]) / Number(parts[1]);
}

const matchesNumber = (value: string, expected: number) => Math.abs(readNumber(value) - expected) <= 0.000050000001;

function Calculation({ rows, onComplete, onReset }: {
  rows: readonly TrainingRow[]; onComplete: () => void; onReset: () => void;
}) {
  const [values, setValues] = useState(['', '', '']);
  const [substitutions, setSubstitutions] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const price = split(rows, 'price');
  const parent = distribution(rows);
  const slot = (label: string, value: number) => ({ label, value });
  const yes = parent.yes / rows.length;
  const no = parent.no / rows.length;
  const [cheap, expensive] = price.groups;
  const questions = [
    { title: 'Entropy ก่อนแบ่ง', value: parent.entropy, formula: 'H=-(p_{\\text{yes}}\\log_2 p_{\\text{yes}}+p_{\\text{no}}\\log_2 p_{\\text{no}})', instruction: 'เอาจำนวนคนซื้อหรือไม่ซื้อหารด้วยจำนวนทั้งหมด แล้วใส่สัดส่วนเดิมทั้งสองช่องของฝั่งนั้น ถ้าสัดส่วนเป็น 0 ให้คิดทั้งพจน์เป็น 0',
      terms: ['−(', slot('สัดส่วนคนซื้อ', yes), '× log₂(', slot('สัดส่วนคนซื้อใน log', yes), ') +', slot('สัดส่วนคนไม่ซื้อ', no), '× log₂(', slot('สัดส่วนคนไม่ซื้อใน log', no), '))'] },
    { title: 'Weighted Entropy ของราคา', value: price.weighted, formula: 'H_{\\text{weighted}}=w_{\\text{cheap}}H_{\\text{cheap}}+w_{\\text{expensive}}H_{\\text{expensive}}', instruction: 'น้ำหนักคือจำนวนคนในกลุ่มหารด้วยจำนวนทั้งหมด ส่วน Entropy ให้คิดจากคนในกลุ่มนั้น กลุ่มว่างใช้ค่า 0',
      terms: ['(', slot('น้ำหนักกลุ่มถูก', cheap.weight), '×', slot('Entropy กลุ่มถูก', cheap.entropy), ') + (', slot('น้ำหนักกลุ่มแพง', expensive.weight), '×', slot('Entropy กลุ่มแพง', expensive.entropy), ')'] },
    { title: 'Information Gain ของราคา', value: price.gain, formula: 'IG=H_{\\text{before}}-H_{\\text{weighted}}', instruction: 'เอาค่าจากข้อ 1 ลบค่าจากข้อ 2',
      terms: [slot('Entropy จากข้อ 1', parent.entropy), '−', slot('Weighted Entropy จากข้อ 2', price.weighted)] },
  ];
  const substitutionCorrect = questions.map(({ terms }) => terms.every(term => typeof term === 'string' || matchesNumber(substitutions[term.label] ?? '', term.value)));
  const answerCorrect = questions.map(({ value }, i) => matchesNumber(values[i], value));
  const correct = answerCorrect.map((right, i) => right && substitutionCorrect[i]);

  function check(event: FormEvent) {
    event.preventDefault(); setChecked(true);
    if (correct.every(Boolean)) onComplete();
  }

  return <form className="dt-box" onSubmit={check}>
    <h3>ใช้ข้อมูลที่แยกไว้แทนค่าในสูตร</h3>
    <p className="dt-note">กรอกตัวเลข <strong>ในช่องของสูตร</strong> ก่อน (เช่น 4/7 หรือ 0.5714) แล้วกรอก <strong>คำตอบสุดท้าย</strong> เป็นทศนิยม 4 ตำแหน่ง ปัดเศษตอนท้าย แล้วกด <strong>ตรวจการคำนวณ</strong></p>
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
      <div className="dt-formula-inputs" role="group" aria-label={`แทนค่า ${question.title}`}>
        {question.terms.map((term, j) => typeof term === 'string' ? <span key={j}>{term}</span> :
          <label key={j}><span>{term.label}</span><input type="text" required placeholder="ใส่ค่า" value={substitutions[term.label] ?? ''}
            aria-invalid={checked && !matchesNumber(substitutions[term.label] ?? '', term.value) || undefined}
            onChange={event => { setChecked(false); onReset(); setSubstitutions({ ...substitutions, [term.label]: event.target.value }); }}/></label>)}
      </div>
      <label>คำตอบสุดท้าย · {question.title}<input type="number" inputMode="decimal" step="any" required value={values[i]}
        aria-invalid={checked && !answerCorrect[i] || undefined} onChange={event => { setChecked(false); onReset(); setValues(values.map((previous, j) => i === j ? event.target.value : previous)); }}/></label>
      {checked && <span className={correct[i] ? 'dt-success' : 'dt-retry'}>{correct[i] ? 'ถูกทั้งค่าที่แทนและคำตอบ' : !substitutionCorrect[i] ? 'เช็กตัวเลขในช่องแทนค่าที่มีกรอบแดง' : 'แทนค่าถูกแล้ว ลองคำนวณคำตอบใหม่'}</span>}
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
