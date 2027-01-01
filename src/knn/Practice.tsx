import { useState } from 'react';
import { MathLine } from '../decisionTree/EntropyFormula';
import { DatasetTable, euclideanFormula, Replacement } from './Explorer';
import { classify, distance, fruits, rank } from './data';

const headings = ['แทนค่าและหาระยะ', 'เลือกเพื่อนบ้าน', 'นับเสียงแล้วทำนาย'];
const labels = ['X₁ · เปลือกของ X', 'q₁ · เปลือกของผลที่ 3', 'X₂ · เมล็ดของ X', 'q₂ · เมล็ดของผลที่ 3'];
const target = fruits.rows[2];
const expected = [fruits.query[0], target.values[0], fruits.query[1], target.values[1], distance(fruits.query, target.values)];
const vote = classify(fruits, 3);

export function Practice() {
  const [step, setStep] = useState(0);
  const [passed, setPassed] = useState(-1);
  const [checked, setChecked] = useState(false);
  const [values, setValues] = useState(['', '', '', '', '']);
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState(['', '', '', '', '']);
  const matched = values.map((value, i) => value !== '' && Math.abs(Number(value) - expected[i]) < 0.005);
  const neighborsCorrect = chosen.length === 3 && vote.neighbors.every(row => chosen.includes(row.id));
  const voteCorrect = vote.counts.every((item, i) => result[i] !== '' && Number(result[i]) === item.count)
    && result[3] === vote.winners[0] && result[4] === 'tie';
  const correct = [matched.every(Boolean), neighborsCorrect, voteCorrect][step];
  function change() { setChecked(false); setPassed(current => Math.min(current, step - 1)); }
  function go(next: number) { setStep(next); setChecked(false); }

  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นแบบฝึกหัด K-NN">{headings.map((heading, i) => <button key={heading} type="button" aria-current={i === step ? 'step' : undefined}
      disabled={i > passed + 1} onClick={() => go(i)}>{i + 1}. {heading}</button>)}</div>
    <div className="dt-note"><strong>สิ่งที่ต้องทำ</strong> {[
      'อ่านพิกัดของ X กับผลที่ 3 จากตาราง กรอกเลขลงในสูตร แล้วใส่ระยะทางในช่องคำตอบ',
      'ดูตารางระยะทาง เลือก 3 ผลที่อยู่ใกล้ X ที่สุด ถ้าเท่ากันให้เลือกหมายเลขน้อยก่อน',
      'นับหนึ่งเสียงต่อผลที่เลือก กรอกคะแนนแต่ละคลาส แล้วตอบว่าคลาสไหนชนะและจะเกิดอะไรขึ้นเมื่อ k = 5',
    ][step]}</div>
    <form className="dt-box" onSubmit={event => { event.preventDefault(); setChecked(true); if (correct) setPassed(current => Math.max(current, step)); }}>
      {step === 0 && <>
        <DatasetTable dataset={fruits}/>
        <p className="dt-formula"><MathLine equation={euclideanFormula}/></p>
        <div className="dt-formula-inputs" role="group" aria-label="แทนค่าในสูตรระยะทาง">
          <span>√ [</span>{[0, 2].map(start => <div className="knn-formula-term" key={start}>
            <span>(</span>{labels.slice(start, start + 2).map((label, offset) => {
              const i = start + offset;
              return <label key={label}>{label}<input type="number" inputMode="numeric" required min="0" max="1" value={values[i]}
                aria-invalid={checked && !matched[i] || undefined} onChange={event => { change(); setValues(values.map((v, j) => i === j ? event.target.value : v)); }}/></label>;
            })}<span>)² {start === 0 ? '+' : ']'}</span>
          </div>)}
        </div>
        <label>คำตอบสุดท้าย · ระยะจาก X ถึงผลที่ 3<input type="number" inputMode="decimal" min="0" step="any" required value={values[4]}
          aria-invalid={checked && !matched[4] || undefined} onChange={event => { change(); setValues([...values.slice(0, 4), event.target.value]); }}/></label>
        <details className="dt-details"><summary>ดูตัวอย่างแทนค่าสำหรับผลที่ 1</summary><Replacement query={fruits.query} values={fruits.rows[0].values} unit={fruits.unit}/></details>
      </>}
      {step === 1 && <fieldset className="knn-choices"><legend>เพื่อนบ้าน 3 ผล</legend>{rank(fruits).map(row => <label key={row.id}>
        <input type="checkbox" checked={chosen.includes(row.id)} onChange={() => { change(); setChosen(chosen.includes(row.id) ? chosen.filter(id => id !== row.id) : [...chosen, row.id]); }}/>
        ผลที่ {row.id} · {row.label} · ระยะ {row.distance.toFixed(2)}
      </label>)}</fieldset>}
      {step === 2 && <>
        <p>ที่ k = 3 เลือกผลที่ {vote.neighbors.map(row => `${row.id} (${row.label})`).join(', ')}</p>
        <div className="dt-controls">{vote.counts.map((item, i) => <label key={item.label}>เสียงของ{item.label}<input type="number" required min={0} max={3} value={result[i]}
          onChange={event => { change(); setResult(result.map((v, j) => i === j ? event.target.value : v)); }}/></label>)}</div>
        <label>ผลทำนายเมื่อ k = 3<select required value={result[3]} onChange={event => { change(); setResult([...result.slice(0, 3), event.target.value, result[4]]); }}>
          <option value="">เลือกคลาส</option>{vote.counts.map(item => <option key={item.label}>{item.label}</option>)}</select></label>
        <label>เมื่อนำทั้ง 5 ผลมาโหวต ผลเป็นอย่างไร?<select required value={result[4]} onChange={event => { change(); setResult([...result.slice(0, 4), event.target.value]); }}>
          <option value="">เลือกผลการโหวต</option><option value="apple">แอปเปิลชนะ</option><option value="banana">กล้วยชนะ</option><option value="tie">แอปเปิลกับกล้วยเสมอ</option></select></label>
      </>}
      <div className="dt-toolbar"><span role="status">{checked && (correct ? step === 2 ? 'ทำแบบฝึกหัดครบทั้ง 3 ขั้นแล้ว' : 'ถูกต้อง กดไปขั้นถัดไปได้' : ['เช็กพิกัดที่แทนกับระยะทางอีกครั้ง', 'เลือกเฉพาะสามระยะที่น้อยที่สุด', 'นับเสียงทีละผล แล้วเช็กว่าคะแนนสูงสุดเสมอกันไหม'][step])}</span>
        <button className="button primary" type="submit">ตรวจคำตอบ</button></div>
    </form>
    <div className="dt-toolbar"><button className="button secondary" type="button" disabled={step === 0} onClick={() => go(step - 1)}>ย้อนขั้น</button>
      {step < 2 && <button className="button primary" type="button" disabled={passed < step} onClick={() => go(step + 1)}>{headings[step + 1]} →</button>}</div>
  </>;
}
