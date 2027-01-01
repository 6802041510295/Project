import { useState } from 'react';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { classify, format, forward, hidden, output, sample, weighted } from './math';
import type { Node, Pair } from './math';
import './neural.css';

export const weightedFormula = 'z=w_1x_1+w_2x_2+b';
export const sigmoidFormula = '\\sigma(z)=\\frac{1}{1+e^{-z}}';

export function WeightedExample({ input, node, digits = 2 }: { input: Pair; node: Node; digits?: number }) {
  const [a, b] = input;
  const [w1, w2] = node.weights;
  const shown = (value: number) => Number.isInteger(value) ? value : format(value, 4);
  return <div className="dt-formula"><MathLine equation={`z\\approx (${w1}\\times ${shown(a)})+(${w2}\\times ${shown(b)})+(${node.bias})\\approx ${format(weighted(input, node), digits)}`}/></div>;
}

export function Diagram({ input = sample, stage = 3 }: { input?: Pair; stage?: number }) {
  const model = forward(input);
  const columns = [
    { label: 'ข้อมูลเข้า', items: [`x₁ = ${input[0]}`, `x₂ = ${input[1]}`] },
    { label: 'ชั้นซ่อน', items: stage >= 1 ? model.activations.map((a, i) => `H${i + 1} ≈ ${format(a)}`) : ['H1', 'H2'] },
    { label: 'ชั้นผลลัพธ์', items: [stage >= 2 ? `คะแนน ≈ ${format(model.score)}` : 'Sigmoid'] },
  ];
  return <div className="nn-diagram" aria-label="ข้อมูลไหลจากชั้นข้อมูลเข้าไปชั้นซ่อนแล้วไปชั้นผลลัพธ์">
    {columns.map((column, i) => <div className="nn-layer" key={column.label} data-current={i === Math.min(stage, 2) || undefined}>
      <strong>{column.label}</strong>{column.items.map(item => <div key={item}>{item}</div>)}
    </div>)}
  </div>;
}

export function HiddenTable({ input = sample }: { input?: Pair }) {
  const model = forward(input);
  return <DataTable caption="ผลจากชั้นซ่อน" headers={['โหนด', 'ค่าน้ำหนัก (w₁,w₂)', 'ไบแอส', 'z', 'หลัง Sigmoid']}
    rows={hidden.map((node, i) => [`H${i + 1}`, node.weights.join(', '), node.bias, format(model.z[i]), format(model.activations[i], 4)])}/>;
}

const stages = ['อ่านค่าเข้า', 'คำนวณ H1 และ H2', 'คำนวณชั้นผลลัพธ์', 'เทียบเกณฑ์แล้วทำนาย'];

export function Demo() {
  const [stage, setStage] = useState(0);
  const model = forward(sample);
  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นสาธิต Neural Network">{stages.map((item, i) => <button key={item} type="button" aria-current={i === stage ? 'step' : undefined} onClick={() => setStage(i)}>{i + 1}. {item}</button>)}</div>
    <p className="dt-note" role="status"><strong>ขั้น {stage + 1} จาก {stages.length} · {stages[stage]}</strong></p>
    <div className="dt-reading dt-build-frame" key={stage}>
      <Diagram stage={stage}/>
      {stage === 0 && <DataTable caption="สัญญาณจากกล่องตัวอย่าง" headers={['ตัวแปร', 'สิ่งที่วัด', 'ค่าที่รับเข้า']}
        rows={[[ 'x₁', 'กล้องพบรอยสีเข้ม', 1 ], [ 'x₂', 'เซนเซอร์พบรอยซีลไม่สม่ำเสมอ', 0 ]]}/>}
      {stage === 1 && <><HiddenTable/><div className="dt-reading-grid">{hidden.map((node, i) => <div className="dt-box" key={i}><strong>H{i + 1}</strong><WeightedExample input={sample} node={node}/></div>)}</div></>}
      {stage === 2 && <><p>นำค่าหลัง Sigmoid ของ H1 และ H2 ไปใช้ต่อ โดยคำนวณด้วยค่าเต็มก่อนปัดเศษ</p>
        <WeightedExample input={model.activations} node={output}/>
        <p className="dt-math-result">หลัง Sigmoid <MathLine equation={`\\sigma(${format(model.outputZ, 4)})\\approx ${format(model.score)}`}/></p></>}
      {stage === 3 && <DataTable caption={`คะแนนของกล่องเดิม ≈ ${format(model.score)}`} headers={['เกณฑ์ส่งตรวจ', 'เทียบคะแนน', 'ผลทำนาย']}
        rows={[0.60, 0.50].map(t => [format(t), `${format(model.score)} ${model.score >= t ? '≥' : '<'} ${format(t)}`, classify(model.score, t)])}/>}
    </div>
    <div className="dt-toolbar"><button className="button secondary" type="button" disabled={!stage} onClick={() => setStage(stage - 1)}>ย้อนขั้น</button>
      {stage < stages.length - 1 && <button className="button primary" type="button" onClick={() => setStage(stage + 1)}>{stages[stage + 1]} →</button>}</div>
  </>;
}

export function Lab() {
  const [input, setInput] = useState<Pair>(sample);
  const [threshold, setThreshold] = useState(0.6);
  const model = forward(input);
  return <>
    <p className="dt-note"><strong>ลองทำ</strong> เริ่มด้วยกล่องเดิม แล้วลดเกณฑ์จาก 0.60 เป็น 0.50 สังเกตว่าคะแนนกับผลทำนายเปลี่ยนเหมือนกันไหม</p>
    <div className="dt-controls">{['x₁ · รอยสีเข้ม', 'x₂ · รอยซีลไม่สม่ำเสมอ'].map((name, i) => <label key={name}>{name}<select value={input[i]} onChange={event => {
      const value = Number(event.target.value); setInput(i === 0 ? [value, input[1]] : [input[0], value]);
    }}><option value={0}>0 · ไม่พบ</option><option value={1}>1 · พบ</option></select></label>)}
      <label>เกณฑ์ส่งตรวจ · {format(threshold)}<input type="range" min="0" max="1" step="0.01" value={threshold}
        onChange={event => setThreshold(Number(event.target.value))}/></label></div>
    <div className="dt-controls" aria-label="เกณฑ์ตัวอย่าง">{[0.5, 0.6].map(t => <button key={t} className="button secondary" type="button" aria-pressed={threshold === t} onClick={() => setThreshold(t)}>เกณฑ์ {format(t)}</button>)}</div>
    <Diagram input={input}/><HiddenTable input={input}/>
    <p className="dt-math-result" role="status">คะแนน {format(model.score, 4)} {model.score >= threshold ? '≥' : '<'} {format(threshold)} · <strong>{classify(model.score, threshold)}</strong></p>
  </>;
}
