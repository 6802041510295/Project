import { useState } from 'react';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { animals, classify, distance, fruits, outcome, rank, sports } from './data';
import type { Coordinates, Dataset } from './data';
import './knn.css';

export const euclideanFormula = 'd(p,q)=\\sqrt{(p_1-q_1)^2+(p_2-q_2)^2}';
const colors = ['#3e56a0', '#a14c28', '#17705a'];

export function Replacement({ query, values, unit }: { query: Coordinates; values: Coordinates; unit: string }) {
  const [x, y] = query, [a, b] = values;
  const squares = [(x - a) ** 2, (y - b) ** 2];
  return <div className="dt-formula knn-equations">
    <MathLine equation={`d=\\sqrt{(${x}-${a})^2+(${y}-${b})^2}`}/>
    <div><MathLine equation={`=\\sqrt{${squares[0]}+${squares[1]}}\\approx ${distance(query, values).toFixed(2)}`}/> {unit}</div>
  </div>;
}

export function DatasetTable({ dataset, includeQuery = true }: { dataset: Dataset; includeQuery?: boolean }) {
  return <DataTable caption={`ชุดข้อมูล · ${dataset.name}`} headers={['รายการ', ...dataset.axes, 'คลาส']}
    rows={[...dataset.rows.map(row => [`ตัวอย่าง ${row.id}`, ...row.values, row.label]), ...(includeQuery ? [[dataset.name, ...dataset.query, 'ยังไม่ทราบ']] : [])]}/>;
}

function RankedTable({ dataset, query = dataset.query, k }: { dataset: Dataset; query?: Coordinates; k?: number }) {
  return <DataTable caption="เรียงระยะทางจากน้อยไปมาก" headers={['อันดับ', 'ตัวอย่าง', ...dataset.axes, 'คลาส', `ระยะ (${dataset.unit})`, ...(k ? ['โหวต'] : [])]}
    rows={rank(dataset, query).map((row, index) => [index + 1, row.id, ...row.values, row.label, row.distance.toFixed(2), ...(k ? [index < k ? '✓ เลือก' : '—'] : [])])}/>;
}

function Graph({ dataset, query, count, onPick }: { dataset: Dataset; query: Coordinates; count: number; onPick?: (value: Coordinates) => void }) {
  const [min, max] = dataset.bounds;
  const width = 440, height = 250;
  const x = (value: number) => 48 + (value - min[0]) / (max[0] - min[0]) * 344;
  const y = (value: number) => 214 - (value - min[1]) / (max[1] - min[1]) * 176;
  const ticks = (i: 0 | 1) => Array.from({ length: max[i] - min[i] + 1 }, (_, n) => min[i] + n);
  const selected = rank(dataset, query).slice(0, count);
  const classes = [...new Set(dataset.rows.map(row => row.label))];
  return <figure className="knn-graph dt-box"><figcaption><strong>{dataset.name}</strong> · ★ ข้อมูลใหม่</figcaption>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`แผนภาพ ${dataset.name} พิกัด ${query.join(', ')} และเพื่อนบ้าน`}>
      {ticks(0).map(n => <g key={n}><line x1={x(n)} x2={x(n)} y1={38} y2={214}/><text x={x(n)} y={233}>{n}</text></g>)}
      {ticks(1).map(n => <g key={n}><line x1={48} x2={392} y1={y(n)} y2={y(n)}/><text x={28} y={y(n) + 4}>{n}</text></g>)}
      {selected.map(row => <line className="knn-edge" key={row.id} x1={x(query[0])} y1={y(query[1])} x2={x(row.values[0])} y2={y(row.values[1])}/>)}
      {dataset.rows.map(row => {
        const shared = dataset.rows.filter(other => other.values[0] === row.values[0] && other.values[1] === row.values[1]);
        const offset = (shared.findIndex(other => other.id === row.id) - (shared.length - 1) / 2) * 19;
        return <g key={row.id}>
          <circle cx={x(row.values[0]) + offset} cy={y(row.values[1])} r={selected.some(item => item.id === row.id) ? 8 : 7}
            fill={colors[classes.indexOf(row.label)]} stroke={selected.some(item => item.id === row.id) ? '#231249' : '#fff'} strokeWidth="2"/>
          <text x={x(row.values[0]) + offset} y={y(row.values[1]) - 13}>{row.id}</text>
        </g>;
      })}
      <text className="knn-star" x={x(query[0])} y={y(query[1]) + 6}>★</text>
      {onPick && <rect x={43} y={33} width={354} height={186} className="knn-hit" onClick={event => {
        const box = event.currentTarget.getBoundingClientRect();
        const wx = ((event.clientX - box.left) / box.width * 354 - 5) / 344;
        const wy = (181 - (event.clientY - box.top) / box.height * 186) / 176;
        const pick = (fraction: number, axis: 0 | 1) => Math.round(min[axis] + Math.max(0, Math.min(1, fraction)) * (max[axis] - min[axis]));
        onPick([pick(wx, 0), pick(wy, 1)]);
      }}/>}
    </svg>
    <p className="dt-muted">แกน X {dataset.axes[0]} · แกน Y {dataset.axes[1]}</p>
    <div className="knn-legend">{classes.map((label, i) => <span key={label} style={{ color: colors[i] }}>● {label}</span>)}</div>
  </figure>;
}

export function Demo() {
  const [step, setStep] = useState(0);
  const titles = ['กำหนด k', 'คำนวณระยะ', 'เลือกเพื่อนบ้าน', 'นับเสียงโหวต'];
  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นตอนสาธิต">{titles.map((title, i) => <button type="button" key={title} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>{i + 1}. {title}</button>)}</div>
    <p className="dt-note" role="status">{[
      'ตั้ง k = 3 เราจะให้เพื่อนบ้าน 3 ตัวโหวตให้สัตว์ปริศนา (20, 10)',
      'ลบพิกัดทีละแกน ยกกำลังสอง บวก แล้วถอดราก ดูตัวอย่างที่ 2 ด้านล่าง',
      'เรียงจากใกล้ไปไกล แล้วเลือกอันดับ 1–3 คือสัตว์ตัวอย่างที่ 1, 2 และ 3',
      'A ได้ 1 เสียง B ได้ 2 เสียง จึงทำนายว่าสัตว์ปริศนาเป็นคลาส B',
    ][step]}</p>
    {step === 0 && <DatasetTable dataset={animals}/>}
    {step === 1 && <Replacement query={animals.query} values={animals.rows[1].values} unit={animals.unit}/>}
    {step >= 2 && <Graph dataset={animals} query={animals.query} count={3}/>}
    {step > 0 && <RankedTable dataset={animals} k={step >= 2 ? 3 : undefined}/>}
    <div className="dt-toolbar"><button type="button" className="button secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>ย้อนขั้น</button>
      {step < titles.length - 1 && <button type="button" className="button primary" onClick={() => setStep(step + 1)}>{titles[step + 1]} →</button>}</div>
  </>;
}

const datasetChoices = [animals, fruits, sports];

export function Lab() {
  const [choice, setChoice] = useState(0);
  const dataset = datasetChoices[choice];
  const [query, setQuery] = useState(animals.query);
  const [k, setK] = useState(3);
  const { counts, winners } = classify(dataset, k, query);
  return <>
    <p className="dt-note"><strong>ลองทำ</strong> เลือกชุดข้อมูล กดบนกราฟหรือเปลี่ยนพิกัด แล้วเปลี่ยน k เพื่อดูว่าเพื่อนบ้านและผลทำนายเปลี่ยนไหม</p>
    <div className="dt-controls">
      <label>ชุดข้อมูล<select value={choice} onChange={event => { const next = Number(event.target.value); setChoice(next); setQuery(datasetChoices[next].query); }}>
        {datasetChoices.map((item, index) => <option value={index} key={item.name}>{item.name}</option>)}
      </select></label>
      {dataset.axes.map((label, axis) => <label key={label}>{label}<select value={query[axis]} onChange={event => {
        const value = Number(event.target.value); setQuery(axis === 0 ? [value, query[1]] : [query[0], value]);
      }}>{Array.from({ length: dataset.bounds[1][axis] - dataset.bounds[0][axis] + 1 }, (_, i) => i + dataset.bounds[0][axis]).map(value => <option key={value}>{value}</option>)}</select></label>)}
      <label>จำนวนเพื่อนบ้าน k<select value={k} onChange={event => setK(Number(event.target.value))}>{dataset.rows.map(row => <option key={row.id}>{row.id}</option>)}</select></label>
    </div>
    <div className="dt-lesson-pair">
      <Graph dataset={dataset} query={query} count={k} onPick={setQuery}/>
      <div className="dt-box"><h3>คะแนนโหวต</h3>{counts.map(item => <p key={item.label}><strong>{item.label}</strong> · {item.count} เสียง</p>)}
        <p className="dt-math-result" role="status">ผลทำนาย <strong>{outcome(winners)}</strong></p>
        <p className="dt-muted">ระยะเท่ากันให้เรียงหมายเลขตัวอย่างน้อยก่อน หากเสียงสูงสุดเท่ากันจะแสดงว่าเสมอ</p>
      </div>
    </div>
    <RankedTable dataset={dataset} query={query} k={k}/>
  </>;
}
