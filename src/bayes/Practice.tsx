import { useState } from 'react';
import { MathLine } from '../decisionTree/EntropyFormula';
import { calculate, decimal, parcels, prediction } from './data';
import type { Fraction } from './data';
import { likelihoodFormula, priorFormula, scoreFormula, SourceTable } from './Explorer';

const scores = calculate(parcels);
const steps = [
  { title: 'หา Prior', formula: priorFormula, instruction: 'นับจำนวนกล่องในแต่ละคลาส แล้วหารด้วยจำนวนกล่องทั้งหมด',
    fields: scores.map(item => ({ label: `Prior · ${item.label}`, value: item.prior })) },
  { title: 'หา Likelihood', formula: likelihoodFormula, instruction: 'แยกกล่องบุบกับไม่บุบก่อน แล้วนับกล่องบางและกล่องที่ไม่ใส่กันกระแทกในแต่ละคลาส',
    fields: scores.flatMap(item => [{ label: `บาง | ${item.label}`, value: item.first }, { label: `ไม่ใส่ | ${item.label}`, value: item.second }]) },
  { title: 'คูณคะแนนและทำนาย', formula: scoreFormula, instruction: 'แทน Prior และ Likelihood ที่คำนวณไว้ลงในช่องของแต่ละคลาส คูณให้ได้คะแนน แล้วเลือกผลทำนาย', fields: [] },
];

function matches(value: string, answer: Fraction) {
  const parts = value.trim().split('/');
  if (parts.length > 2 || parts.some(part => !part.trim() || !Number.isFinite(Number(part)))) return false;
  const number = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
  return Math.abs(number - decimal(answer)) <= 0.00005 + Number.EPSILON;
}

export function Practice() {
  const [step, setStep] = useState(0);
  const [passed, setPassed] = useState(-1);
  const [values, setValues] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState('');
  const [checked, setChecked] = useState(false);
  const current = steps[step];
  const scoreFields = scores.map(item => [
    { label: `${item.label} · แทน Prior`, value: item.prior }, { label: `${item.label} · แทน Likelihood กล่องบาง`, value: item.first },
    { label: `${item.label} · แทน Likelihood ไม่ใส่กันกระแทก`, value: item.second }, { label: `${item.label} · คะแนนสุดท้าย`, value: item.score },
  ]);
  const right = (field: { label: string; value: Fraction }) => matches(values[field.label] ?? '', field.value);
  const correct = step < 2 ? current.fields.every(right) : scoreFields.flat().every(right) && choice === prediction(scores);

  function update() { setChecked(false); setPassed(previous => Math.min(previous, step - 1)); }
  function go(index: number) { setStep(index); setChecked(false); }
  function input(field: { label: string; value: Fraction }) {
    return <label key={field.label}>{field.label}<input type="text" required placeholder="เช่น 1/2 หรือ 0.5000"
      value={values[field.label] ?? ''} aria-invalid={checked && !right(field) || undefined}
      onChange={event => { update(); setValues({ ...values, [field.label]: event.target.value }); }}/></label>;
  }

  return <>
    <p className="dt-note"><strong>โจทย์ฝึก</strong> พัสดุใหม่ใช้กล่องบางและไม่ใส่วัสดุกันกระแทก ทำนายว่ากล่องจะบุบไหม</p>
    <div className="dt-stepper" role="group" aria-label="ขั้นแบบฝึกหัด Naïve Bayes">{steps.map((item, index) => <button key={item.title} type="button" aria-current={index === step ? 'step' : undefined}
      disabled={index > passed + 1} onClick={() => go(index)}>{index + 1}. {item.title}</button>)}</div>
    {step === 0 ? <SourceTable dataset={parcels}/> : <details className="dt-details"><summary>เปิดตารางพัสดุ A–I</summary><SourceTable dataset={parcels}/></details>}
    <form className="dt-box" onSubmit={event => { event.preventDefault(); setChecked(true); if (correct) setPassed(previous => Math.max(previous, step)); }}>
      <h3>{current.title}</h3><p>{current.instruction}</p>
      <p className="dt-formula"><MathLine equation={current.formula}/></p>
      {step === 0 && <p className="dt-muted">N(C) คือจำนวนกล่องในคลาส และ N คือจำนวนกล่องทั้งหมด</p>}
      {step === 1 && <p className="dt-muted">N(X,C) คือจำนวนกล่องที่ตรงกับคุณลักษณะในคลาสนั้น ส่วน N(C) คือจำนวนกล่องทั้งหมดในคลาสนั้น</p>}
      <p className="dt-muted">กรอกเป็นเศษส่วนหรือทศนิยม 4 ตำแหน่งก็ได้</p>
      {step < 2 ? <div className="dt-formula-inputs">{current.fields.map(input)}</div> : <>
        {scoreFields.map((fields, index) => <fieldset className="dt-box" key={scores[index].label}><legend>{scores[index].label}</legend>
          <div className="dt-formula-inputs">{input(fields[0])}<span>×</span>{input(fields[1])}<span>×</span>{input(fields[2])}<span>=</span>{input(fields[3])}</div>
        </fieldset>)}
        <label>ผลทำนาย<select required value={choice} aria-invalid={checked && choice !== prediction(scores) || undefined}
          onChange={event => { update(); setChoice(event.target.value); }}><option value="">เลือกคลาสที่คะแนนสูงกว่า</option>{parcels.labels.map(label => <option key={label}>{label}</option>)}</select></label>
      </>}
      <div className="dt-toolbar"><span role="status">{checked && (correct ? step === 2 ? 'ทำแบบฝึกหัดครบทั้ง 3 ขั้นแล้ว' : 'ถูกต้อง ไปขั้นถัดไปได้' : 'ลองเช็กตัวเศษ ตัวหาร หรือคะแนนในช่องที่มีกรอบแดง')}</span>
        <button className="button primary" type="submit">ตรวจคำตอบ</button></div>
    </form>
    <div className="dt-toolbar"><button className="button secondary" type="button" disabled={!step} onClick={() => go(step - 1)}>ย้อนขั้น</button>
      {step < 2 && <button className="button primary" type="button" disabled={passed < step} onClick={() => go(step + 1)}>{steps[step + 1].title} →</button>}</div>
  </>;
}
