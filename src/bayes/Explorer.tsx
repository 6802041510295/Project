import { useState } from 'react';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { calculate, decimal, fraction, parcels, prediction, weather } from './data';
import type { Dataset, Features, Fraction, Sample } from './data';

export const priorFormula = 'P(C)=\\frac{N(C)}{N}';
export const likelihoodFormula = 'P(X\\mid C)=\\frac{N(X,C)}{N(C)}';
export const scoreFormula = 'S(C)=P(C)\\times P(X_1\\mid C)\\times P(X_2\\mid C)';
const tex = ([top, bottom]: Fraction) => `\\frac{${top}}{${bottom}}`;

export function SourceTable({ dataset, rows = dataset.samples, caption = dataset.name }: { dataset: Dataset; rows?: readonly Sample[]; caption?: string }) {
  return <DataTable caption={caption} headers={[dataset.idLabel, ...dataset.axes, 'ผลจริง (คลาส)']} rows={rows}/>;
}

export function PriorTable({ dataset }: { dataset: Dataset }) {
  return <DataTable caption="Prior ของแต่ละคลาส" headers={['คลาส', 'ในคลาส / ทั้งหมด', 'Prior']}
    rows={calculate(dataset).map(item => [item.label, <MathLine equation={tex(item.prior)}/>, decimal(item.prior).toFixed(4)])}/>;
}

export function LikelihoodTable({ dataset, input = dataset.query }: { dataset: Dataset; input?: Features }) {
  return <DataTable caption="Likelihood · นับแยกในคลาสเดียวกัน" headers={['คลาส', 'จำนวนในคลาส', `${dataset.axes[0]} = ${input[0]}`, `${dataset.axes[1]} = ${input[1]}`]}
    rows={calculate(dataset, input).map(item => [item.label, item.rows.length, fraction(item.first), fraction(item.second)])}/>;
}

export function ScoreTable({ dataset, input = dataset.query }: { dataset: Dataset; input?: Features }) {
  const scores = calculate(dataset, input);
  return <>
    <div className="dt-math-equation"><MathLine equation={scoreFormula}/></div>
    <DataTable caption="แทนค่าแล้วคูณภายในคลาสเดียวกัน" headers={['คลาส', 'Prior × Likelihood 1 × Likelihood 2', 'คะแนน']}
      rows={scores.map(item => [item.label, <MathLine equation={[item.prior, item.first, item.second].map(tex).join('\\times')}/>, <MathLine equation={tex(item.score)}/>])}/>
  </>;
}

const demoSteps = ['ดูข้อมูลฝึก', 'หา Prior', 'หา Likelihood', 'แทนค่าและคูณ', 'เปรียบเทียบคะแนน'];
const demoNotes = [
  'วันที่ 1–8 มีผลจริงแล้ว ใช้เป็นข้อมูลฝึก วันที่ 9 มีเมฆดำและลมแรง แต่ยังไม่รู้ผลช่วงบ่าย',
  'นับฝนตก 4 วันและไม่ตก 4 วัน หารด้วย 8 วันทั้งคู่',
  'แยกกลุ่มฝนตกกับไม่ตก แล้วนับเมฆดำและลมแรงในแต่ละกลุ่ม ตัวหารคือจำนวนวันในกลุ่มนั้น',
  'เอา Prior ของแต่ละคลาสคูณกับ Likelihood ของเมฆดำและลมแรงในคลาสเดียวกัน',
  'เทียบ 3/8 กับ 1/32 คะแนนคลาสฝนตกสูงกว่า จึงทำนายว่าบ่ายวันที่ 9 ฝนตก',
];

export function Demo() {
  const [step, setStep] = useState(0);
  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นตอนสาธิต">{demoSteps.map((title, index) => <button key={title} type="button" aria-current={step === index ? 'step' : undefined} onClick={() => setStep(index)}>{index + 1}. {title}</button>)}</div>
    <p className="dt-note" role="status"><strong>ขั้น {step + 1} จาก {demoSteps.length} · {demoSteps[step]}</strong><br/>{demoNotes[step]}</p>
    <div className="dt-reading dt-build-frame" key={step}>
      {step === 0 && <SourceTable dataset={weather}/>}
      {step === 1 && <PriorTable dataset={weather}/>}
      {step === 2 && <LikelihoodTable dataset={weather}/>}
      {step === 3 && <ScoreTable dataset={weather}/>}
      {step === 4 && <p className="dt-math-result">ผลทำนายวันที่ 9 <strong>{prediction(calculate(weather))}</strong> · <MathLine equation="\frac{3}{8}>\frac{1}{32}"/></p>}
    </div>
    <div className="dt-toolbar"><button className="button secondary" type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>ย้อนขั้น</button>
      {step < demoSteps.length - 1 && <button className="button primary" type="button" onClick={() => setStep(step + 1)}>{demoSteps[step + 1]} →</button>}</div>
  </>;
}

const examples = [weather, parcels];

export function Lab() {
  const [selected, setSelected] = useState(0);
  const [input, setInput] = useState<Features>(weather.query);
  const dataset = examples[selected];
  const scores = calculate(dataset, input);
  return <>
    <p className="dt-note"><strong>ลองทำ</strong> เปลี่ยนคุณลักษณะทีละช่อง แล้วดูว่า Likelihood คะแนน และคำทำนายเปลี่ยนอย่างไร</p>
    <div className="dt-controls"><label>ชุดข้อมูล<select value={selected} onChange={event => {
      const next = Number(event.target.value); setSelected(next); setInput(examples[next].query);
    }}>{examples.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}</select></label>
      {dataset.axes.map((label, i) => <label key={label}>{label}<select value={input[i]} onChange={event => {
        setInput(i === 0 ? [event.target.value, input[1]] : [input[0], event.target.value]);
      }}>{dataset.values[i].map(value => <option key={value}>{value}</option>)}</select></label>)}
    </div>
    <LikelihoodTable dataset={dataset} input={input}/>
    <ScoreTable dataset={dataset} input={input}/>
    <p className="dt-math-result" role="status">ผลทำนาย <strong>{prediction(scores)}</strong></p>
    <details className="dt-details"><summary>ดูข้อมูลฝึกที่ใช้คำนวณ</summary><SourceTable dataset={dataset}/></details>
    <p className="dt-muted">คะแนนสองคลาสใช้เปรียบเทียบกัน ช่องคะแนนยังเป็นค่าก่อนปรับให้รวมกันเป็น 1</p>
  </>;
}
