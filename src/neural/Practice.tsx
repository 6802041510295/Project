import { useState } from 'react';
import { MathLine } from '../decisionTree/EntropyFormula';
import { DataTable } from '../decisionTree/Visuals';
import { classify, minMax, sigmoid, weighted } from './math';
import { sigmoidFormula, weightedFormula } from './Explorer';

const raw = 50, min = 20, max = 60;
const node = { weights: [1.2, -0.8], bias: -0.5 } as const;
const input = [0.75, 0.25] as const;
const z = weighted(input, node), score = sigmoid(z);
const stages = [
  { title: 'ปรับสเกล', instruction: 'ใช้ค่าต่ำสุดและสูงสุดจากชุดฝึก กรอกค่า x กับช่วงของชุดฝึก แล้วหาค่า x′', formula: "x'=\\frac{x-x_{\\min}}{x_{\\max}-x_{\\min}}",
    fields: [['x ที่อ่านได้', raw], ['ค่าต่ำสุดชุดฝึก', min], ['ค่าสูงสุดชุดฝึก', max], ['คำตอบ x′', minMax(raw, min, max)]] },
  { title: 'แทนค่าในผลรวมถ่วงน้ำหนัก', instruction: 'นำค่า H1 และ H2 มาแทนเป็น x₁ และ x₂ คูณกับน้ำหนักที่ตรงกัน แล้วบวกไบแอสหนึ่งครั้ง', formula: weightedFormula,
    fields: [['ค่า H1', input[0]], ['น้ำหนักจาก H1', node.weights[0]], ['ค่า H2', input[1]], ['น้ำหนักจาก H2', node.weights[1]], ['ไบแอส b', node.bias], ['คำตอบ z', z]] },
  { title: 'ใช้ Sigmoid แล้วเทียบเกณฑ์', instruction: 'นำ z จากขั้นก่อนมาแทนใน Sigmoid ได้คะแนนเท่าไร ปัดคำตอบเป็นทศนิยม 2 ตำแหน่ง แล้วเทียบเกณฑ์ส่งตรวจ 0.60', formula: sigmoidFormula,
    fields: [['ค่า z จากขั้นก่อน', z], ['คำตอบหลัง Sigmoid', score]] },
] as const;

export function Practice() {
  const [stage, setStage] = useState(0);
  const [passed, setPassed] = useState(-1);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState('');
  const [checked, setChecked] = useState(false);
  const current = stages[stage];
  const correct = (label: string, value: number) => Boolean(fields[label]?.trim()) && Math.abs(Number(fields[label]) - value) < 0.005000001;
  const matches = current.fields.every(([label, value]) => correct(label, value)) && (stage !== 2 || choice === classify(score, 0.60));
  function move(next: number) { setStage(next); setChecked(false); }
  function edit() { setChecked(false); setPassed(currentlyPassed => Math.min(currentlyPassed, stage - 1)); }

  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นแบบฝึกหัด Neural Network">{stages.map((item, i) => <button type="button" key={item.title} aria-current={stage === i ? 'step' : undefined}
      disabled={i > passed + 1} onClick={() => move(i)}>{i + 1}. {item.title}</button>)}</div>
    <p className="dt-note"><strong>สิ่งที่ต้องทำ</strong> {current.instruction}</p>
    {stage === 0 && <DataTable caption="ค่าแรงกด" headers={['ข้อมูล', 'ค่าต่ำสุด', 'ค่าสูงสุด']} rows={[
      ['ชุดฝึก', min, max], ['ชุดทดสอบ', 30, 70], ['ค่าที่อ่านได้ของกล่องใหม่', raw, '—'],
    ]}/>}
    {stage === 1 && <DataTable caption="โหนดผลลัพธ์ของกล่องอีกตัวอย่าง" headers={['ค่าเข้าจาก', 'ค่าหลัง Activation', 'น้ำหนัก', 'ไบแอส']}
      rows={[[ 'H1', input[0], node.weights[0], node.bias ], [ 'H2', input[1], node.weights[1], 'บวกครั้งเดียวต่อโหนด' ]]}/>}
    <form className="dt-box" onSubmit={event => { event.preventDefault(); setChecked(true); if (matches) setPassed(value => Math.max(value, stage)); }}>
      <h3>{current.title}</h3><p className="dt-formula"><MathLine equation={current.formula}/></p>
      <div className="dt-formula-inputs">{current.fields.map(([label, value]) => <label key={label}>{label}<input type="number" required step="any" inputMode="decimal" value={fields[label] ?? ''}
        aria-invalid={checked && !correct(label, value) || undefined} onChange={event => { edit(); setFields({ ...fields, [label]: event.target.value }); }}/></label>)}</div>
      {stage === 2 && <label>ผลทำนายเมื่อเกณฑ์ส่งตรวจ 0.60<select required value={choice} aria-invalid={checked && choice !== classify(score, 0.60) || undefined}
        onChange={event => { edit(); setChoice(event.target.value); }}><option value="">เลือกคลาส</option><option>ผ่าน</option><option>ส่งตรวจ</option></select></label>}
      <div className="dt-toolbar"><span role="status">{checked && (matches ? stage === 2 ? 'ทำแบบฝึกหัดครบทั้ง 3 ขั้นแล้ว' : 'ถูกต้อง ไปขั้นถัดไปได้' : 'ตรวจตัวเลขหรือคำตอบในช่องกรอบแดง')}</span>
        <button className="button primary" type="submit">ตรวจคำตอบ</button></div>
    </form>
    <div className="dt-toolbar"><button className="button secondary" type="button" disabled={!stage} onClick={() => move(stage - 1)}>ย้อนขั้น</button>
      {stage < 2 && <button className="button primary" type="button" disabled={passed < stage} onClick={() => move(stage + 1)}>{stages[stage + 1].title} →</button>}</div>
  </>;
}
