import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../decisionTree/Visuals';
import { classificationUnit, url } from '../model';
import { baseballCounts, baseballDays, countsForClass, outcome, outcomes, practiceMatrix, scores } from './math';

const terms = ['Accuracy', 'Precision', 'Recall', 'F1-score'] as const;
const meanings = ['ทายถูกจากทั้งหมด', 'ที่ทายว่าบวก ถูกจริงกี่ส่วน', 'จากบวกจริง ตรวจเจอกี่ส่วน', 'ค่าเฉลี่ยฮาร์มอนิกของ Precision กับ Recall'];
const formulas = ['(TP + TN) ÷ (TP + TN + FP + FN)', 'TP ÷ (TP + FP)', 'TP ÷ (TP + FN)', '2 × Precision × Recall ÷ (Precision + Recall)'];
const percent = (value: number | null) => value === null ? 'คำนวณไม่ได้' : `${+(100 * value).toFixed(2)}%`;
const evaluationPath = url('lessons', classificationUnit, '3.5');
export const evaluationDemoPath = `${evaluationPath}/lab`;
export const evaluationPracticePath = `${evaluationPath}/quiz/practice`;

export function Evaluation() {
  const calculations = ['(3 + 3) ÷ (3 + 3 + 1 + 3)', '3 ÷ (3 + 1)', '3 ÷ (3 + 3)', '(2 × 0.75 × 0.50) ÷ (0.75 + 0.50)'];
  const values = Object.values(scores(baseballCounts));
  return <>
    <p><strong>Confusion Matrix</strong> เทียบผลที่ทำนายกับผลจริงทีละรายการ แล้วนับรวมลงตารางนี้ แถวคือ <strong>ผลทำนาย</strong> คอลัมน์คือ <strong>ผลจริง</strong> ช่องแนวทแยงคือทายถูก</p>
    <DataTable caption="คัดกรองอีเมล · กำหนดให้สแปมเป็นคลาสบวก" headers={['ผลทำนาย / ผลจริง', 'สแปม (+)', 'ปกติ (−)']} rows={[
      ['ทายว่าสแปม', 'TP 8 · จับสแปมได้', 'FP 2 · กักอีเมลปกติผิด'],
      ['ทายว่าปกติ', 'FN 2 · ปล่อยสแปมหลุด', 'TN 18 · ปล่อยอีเมลปกติถูก'],
    ]}/>
    <p>หลายคลาสใช้หนึ่งแถวและหนึ่งคอลัมน์ต่อคลาส ถ้าอยากวัดคลาสเดียว ให้คลาสนั้นเป็นบวกและรวมคลาสที่เหลือเป็นลบ</p>
    <DataTable caption="แทนสูตรจากโจทย์เบสบอล 10 วัน · จัดการแข่งขันคือคลาสบวก" headers={['ตัวชี้วัด', 'อ่านว่า', 'สูตรและตัวอย่าง']} rows={terms.map((term, i) => [
      term, meanings[i], <>{formulas[i]}<br/><strong>{calculations[i]} = {percent(values[i])}</strong></>,
    ])}/>
    <p className="dt-note">Precision 75% คือทายว่าจัด 4 วันแล้วถูก 3 วัน ส่วน Recall 50% คือจาก 6 วันที่จัดจริง ตรวจพบ 3 วัน ถ้าตัวหารเป็นศูนย์ให้ระบุว่าคำนวณไม่ได้ โดยเฉพาะงานที่บางคลาสพบไม่บ่อย ควรดูคะแนนรายคลาสประกอบ Accuracy ซึ่งนับแนวทแยงหารด้วยจำนวนข้อมูลทั้งหมด</p>
    <DataTable caption="วิธีแบ่งข้อมูลเพื่อประเมิน" headers={['วิธี', 'ทำอย่างไร', 'อ่านผลอย่างไร']} rows={[
      ['Self Consistency Test', 'ใช้ชุดเดียวกันฝึกและทดสอบ', 'ดูผลเบื้องต้นบนชุดฝึก คะแนนอาจสูงกว่าบนข้อมูลใหม่'],
      ['Split Test', 'แยกชุดฝึกและชุดทดสอบ เช่น 70:30', 'ทำได้เร็ว ผลขึ้นกับข้อมูลที่ถูกเลือกไปแต่ละชุด'],
      ['Cross-validation', 'แบ่งหลายส่วนขนาดใกล้กันแล้วสลับส่วนทดสอบ', 'สรุปคะแนนจากทุกรอบ แต่ละส่วนเป็นชุดทดสอบหนึ่งครั้ง'],
    ]}/>
    <div><Link className="button primary" to={evaluationDemoPath}>เปิดหน้าสาธิต</Link></div>
  </>;
}

const reviewClasses = ['บวก', 'กลาง', 'ลบ'];
const reviewMatrix = [[5, 1, 0], [1, 3, 1], [0, 1, 4]];

export function EvaluationDemo() {
  const [dayIndex, setDay] = useState(0);
  const [positive, setPositive] = useState(0);
  const [fold, setFold] = useState(0);
  const counted = baseballDays.slice(0, dayIndex + 1);
  const day = baseballDays[dayIndex];
  const total = (cell: typeof outcomes[number]) => counted.filter(record => outcome(record.actual, record.predicted) === cell).length;
  const review = countsForClass(reviewMatrix, positive);
  return <>
    <article className="dt-box"><h3>นับผลแข่งเบสบอลทีละวัน</h3><p>ดูผลจริงกับผลทำนาย แล้วดูว่าตารางเพิ่มในช่องไหน</p>
      <p className="dt-step-result" role="status">วันที่ {day.day} · ผลจริง {day.actual ? 'จัด' : 'ไม่จัด'} · ทำนาย {day.predicted ? 'จัด' : 'ไม่จัด'} · นับเพิ่มในช่อง {outcome(day.actual, day.predicted)}</p>
      <DataTable caption={`นับแล้ว ${counted.length} จาก 10 วัน`} headers={['ผลทำนาย / ผลจริง', 'จัด', 'ไม่จัด']} rows={[
        ['ทายว่าจัด', `${total('TP')} (TP)`, `${total('FP')} (FP)`], ['ทายว่าไม่จัด', `${total('FN')} (FN)`, `${total('TN')} (TN)`],
      ]}/>
      <div className="dt-stepper" role="group" aria-label="สลับวันแข่งขัน">
        <button type="button" disabled={dayIndex === 0} onClick={() => setDay(dayIndex - 1)}>วันก่อนหน้า</button>
        <button type="button" disabled={dayIndex === baseballDays.length - 1} onClick={() => setDay(dayIndex + 1)}>วันถัดไป</button>
      </div>
    </article>
    <article className="dt-box"><h3>ลองเปลี่ยนคลาสบวกในงานหลายคลาส</h3>
      <DataTable caption="ตัวอย่างผลจำแนกรีวิว 16 รายการ" headers={['ผลทำนาย / ผลจริง', ...reviewClasses]} rows={reviewMatrix.map((values, i) => [`ทายว่า${reviewClasses[i]}`, ...values])}/>
      <div className="dt-stepper" role="group" aria-label="เลือกคลาสบวก">{reviewClasses.map((label, i) => <button type="button" key={label} aria-pressed={positive === i} aria-current={positive === i ? 'true' : undefined} onClick={() => setPositive(i)}>ให้ “{label}” เป็นคลาสบวก</button>)}</div>
      <p className="dt-step-result" role="status">คลาส {reviewClasses[positive]} · TP {review.TP} · FP {review.FP} · FN {review.FN} · TN {review.TN} · Precision {percent(scores(review).precision)} · Recall {percent(scores(review).recall)}</p>
      <p>Accuracy รวม = (5 + 3 + 4) ÷ 16 = 75%</p>
    </article>
    <article className="dt-box"><h3>สลับชุดทดสอบแบบ 5-fold</h3><p>กดเลือกรอบเพื่อดูว่าจาก 5 ส่วน ส่วนไหนไว้ทดสอบ ส่วนที่เหลือใช้ฝึก</p>
      <div className="dt-stepper" role="group" aria-label="รอบตรวจสอบไขว้">{[0, 1, 2, 3, 4].map(i => <button type="button" key={i} aria-current={i === fold ? 'step' : undefined} onClick={() => setFold(i)}>รอบ {i + 1}</button>)}</div>
      <DataTable caption={`รอบ ${fold + 1} · ทดสอบด้วยส่วนที่ ${fold + 1}`} headers={['รอบ', 'ส่วนที่ 1', 'ส่วนที่ 2', 'ส่วนที่ 3', 'ส่วนที่ 4', 'ส่วนที่ 5']} rows={[[fold + 1, ...[0, 1, 2, 3, 4].map(i => i === fold ? <strong>ทดสอบ</strong> : 'ฝึก')]]}/>
      <p>เมื่อครบ 5 รอบ แต่ละส่วนถูกใช้ทดสอบหนึ่งครั้ง นำคะแนนทั้งห้ารอบมาสรุป เช่น หาค่าเฉลี่ย</p>
    </article>
  </>;
}

export function EvaluationPractice() {
  const [stage, setStage] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const counts = countsForClass(practiceMatrix, 0);
  const fields = stage === 0 ? outcomes : terms;
  const expected = stage === 0 ? outcomes.map(field => counts[field]) : Object.values(scores(counts)).map(value => Number(((value ?? 0) * 100).toFixed(2)));
  const matches = fields.map((field, i) => answers[field]?.trim() && Math.abs(Number(answers[field]) - expected[i]) < 0.001);
  const complete = matches.every(Boolean);
  return <>
    <p>โรงงานตรวจชิ้นส่วน 40 ชิ้น กำหนดให้ <strong>ร้าว</strong> เป็นคลาสบวก ลองอ่านตารางแล้วคำนวณด้วยตัวเอง</p>
    <DataTable caption="ผลทำนายเทียบกับผลตรวจจริง" headers={['ผลทำนาย / ผลจริง', 'ร้าว', 'ไม่ร้าว']} rows={practiceMatrix.map((row, i) => [i === 0 ? 'ทายว่าร้าว' : 'ทายว่าไม่ร้าว', ...row])}/>
    <article className="dt-box"><h3>{stage === 0 ? '1. อ่านค่า TP, FP, FN และ TN' : '2. คำนวณตัวชี้วัด'}</h3>
      <p>{stage === 0 ? 'ใส่จำนวนชิ้นของแต่ละช่อง แถวคือผลทำนาย คอลัมน์คือผลตรวจจริง' : 'ใส่เป็นเปอร์เซ็นต์โดยไม่ต้องพิมพ์เครื่องหมาย % ปัดเป็นทศนิยม 2 ตำแหน่งตอนจบ'}</p>
      {stage === 1 && <DataTable caption="สูตรคำนวณ" headers={['ตัวชี้วัด', 'สูตร']} rows={terms.map((term, i) => [term, formulas[i]])}/>}
      <form className="dt-reading" onSubmit={event => { event.preventDefault(); setChecked(true); }}>
        <div className="dt-formula-inputs">{fields.map((field, i) => <label key={field}>{field}{stage === 1 ? ' (%)' : ''}
          <input type="number" step={stage === 1 ? 'any' : 1} min="0" max={stage === 1 ? 100 : 40} value={answers[field] ?? ''} required
            aria-invalid={checked && !matches[i]} onChange={event => { setAnswers({ ...answers, [field]: event.target.value }); setChecked(false); }}/>
        </label>)}</div>
        <div><button className="button primary" type="submit">ตรวจคำตอบ</button></div>
        {checked && <p className="dt-step-result" role="status" data-outcome={complete}>{complete
          ? stage === 0 ? 'ถูกต้อง ชิ้นร้าวหลุดผ่าน 2 ชิ้น และชิ้นดีถูกกันไว้ 4 ชิ้น' : 'ทำครบแล้ว · ระบบตรวจพบ 7 จาก 9 ชิ้นที่ร้าวจริง จึงได้ Recall 77.78%'
          : stage === 0 ? 'ลองดูช่องที่ยังผิด แล้วเทียบผลทำนายด้านซ้ายกับผลจริงด้านบน' : 'ลองดูช่องที่ยังผิด แล้วเช็กตัวหาร คำนวณจากค่าเต็มก่อนปัดเป็นเปอร์เซ็นต์'}</p>}
      </form>
      {checked && complete && stage === 0 && <div><button className="button secondary" type="button" onClick={() => { setStage(1); setChecked(false); }}>ไปคำนวณตัวชี้วัด →</button></div>}
    </article>
  </>;
}
