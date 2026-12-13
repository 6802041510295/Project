import { useEffect, useRef, useState } from 'react';
import { ClipboardList, ChevronRight, Lock, Trophy } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { units } from '../model';
import { questions } from './questions';
import { agglomerativeQuestions } from './agglomerativeQuestions';
import { clusteringQuestions } from './clusteringQuestions';
import { AgglomerativeContext, DendrogramChoice } from './AgglomerativeContext';
import './assessment.css';

const modes = [
  { id: 'pre', title: 'ก่อนเรียน', english: 'Pre-test' },
  { id: 'post', title: 'หลังเรียน', english: 'Post-test' },
] as const;
type Mode = typeof modes[number]['id'];
type Result = { score: number; submittedAt: string };
const topicRows = [
  { route: 'clustering', title: 'การจัดกลุ่มข้อมูล (Clustering)', api: 'clustering', bank: clusteringQuestions },
  { route: '4.4.1', title: 'K-Means', api: 'kmeans', bank: questions },
  { route: '4.4.2', title: 'Agglomerative Clustering', api: 'agglomerative', bank: agglomerativeQuestions },
] as const;
type QuizTopic = typeof topicRows[number];

export function Assessment({ path }: { path: string }) {
  const [, , modeId, unit, topic, ...rest] = path.split('/');
  const mode = modes.find(item => item.id === modeId);
  const selectedTopic = topicRows.find(item => item.route === topic);
  if ((modeId && !mode) || (unit && unit !== '4') || (topic && (!selectedTopic || !unit)) || rest.length) {
    return <Navigate to="/quiz" replace/>;
  }
  const base = mode ? `/quiz/${mode.id}` : '/quiz';
  return <section className="panel assessment" aria-labelledby="assessment-title">
    <header className="assessment-header">
      <span className="assessment-icon"><ClipboardList aria-hidden="true"/></span>
      <div><h1 id="assessment-title">แบบทดสอบ</h1><p>Chapter Quiz</p></div>
    </header>
    <nav className="quiz-switch assessment-switch" aria-label="ประเภทแบบทดสอบ">
      {modes.map(item => <Link key={item.id} to={`/quiz/${item.id}`} aria-current={mode?.id === item.id ? 'page' : undefined}>
        <b>{item.title}</b><small>{item.english}</small>
      </Link>)}
    </nav>
    {!mode && <p className="assessment-intro">เลือกแบบทดสอบก่อนเรียนหรือหลังเรียนเพื่อเริ่มประเมินความรู้</p>}
    {mode && !unit && <>
      <h2>เลือกหน่วยการเรียน</h2>
      <ul className="assessment-list units">
        {units.slice(0, 4).map((item, index) => <li key={item.title}>
          {index === 3 ? <Link to={`${base}/4`}>
            <span><small>หน่วยที่ 4</small><strong>{item.thai} ({item.title})</strong></span><ChevronRight aria-hidden="true"/>
          </Link> : <div className="assessment-locked">
            <span><small>หน่วยที่ {index + 1}</small><strong>{item.thai}</strong></span>
            <span className="assessment-status"><Lock size={14} aria-hidden="true"/> ยังไม่เปิด</span>
          </div>}
        </li>)}
      </ul>
    </>}
    {mode && unit && !topic && <>
      <Link className="assessment-back" to={base}>กลับไปเลือกหน่วย</Link>
      <h2>หน่วยที่ 4 การจัดกลุ่มข้อมูล (Clustering)</h2>
      <ul className="assessment-list">
        {topicRows.map(({ route, title, bank }) => <li key={route}>
          <Link to={`${base}/4/${route}`}>
            <strong>{title}</strong><span className="assessment-status">{bank.length} ข้อ <ChevronRight size={17} aria-hidden="true"/></span>
          </Link>
        </li>)}
      </ul>
    </>}
    {mode && selectedTopic && <Quiz key={`${mode.id}/${topic}`} mode={mode.id} title={mode.title} topic={selectedTopic}/>}
  </section>;
}

const letters = ['ก', 'ข', 'ค', 'ง'];
const customers = [
  ['A', 20, '1,000', 1, 2], ['B', 22, '1,000', 2, 2], ['C', 24, '1,500', 3, 3],
  ['D', 30, '2,000', 6, 4], ['E', 34, '3,000', 8, 6], ['F', 36, '3,000', 9, 6],
];
const customerTableQuestions = new Set([2, 4, 5, 6, 7, 8, 9, 10, 12, 15]);

function CaseStudy({ index }: { index: number }) {
  const number = index + 1;
  const showCustomers = customerTableQuestions.has(number);
  const showInitialCentroids = number >= 4 && number <= 6;
  const showUpdatedCentroids = number === 10 || number === 11;
  if (!showCustomers && !showUpdatedCentroids && number !== 1) return null;
  return <div className="assessment-context">
    {(showCustomers || number === 1) && <div>
      <strong>กรณีศึกษา · การจัดกลุ่มลูกค้าห้างสรรพสินค้า</strong>
      <p>ฝ่ายการตลาดมีงบสำหรับโปรโมชัน 2 แบบ จึงทดลองใช้ K-Means กับข้อมูลสมมติของลูกค้า 6 ราย โดยใช้ยอดซื้อสะสมจากระบบสมาชิกในรอบ 12 เดือนเดียวกัน และใช้อายุ ณ วันสิ้นรอบ ทีมกำหนดให้ x = (อายุ − 18) ÷ 2 และ y = ยอดใช้จ่าย ÷ 500 เพื่อให้ช่วงค่าของสองแกนใกล้กัน แล้วใช้ระยะทางยูคลิดบนพิกัด (x, y)</p>
      {showCustomers && <div className="assessment-table"><table>
        <caption>ข้อมูลลูกค้า A–F</caption>
        <thead><tr>{['รหัสลูกค้า', 'อายุ (ปี)', 'ยอดใช้จ่าย (บาท)', 'x', 'y'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{customers.map(([id, ...values]) => <tr key={id}><th scope="row">{id}</th>{values.map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody>
      </table></div>}
    </div>}
    {number === 11 && <p>สูตรปรับสเกลจากกรณีศึกษา · x = (อายุ − 18) ÷ 2 และ y = ยอดใช้จ่าย ÷ 500</p>}
    {showInitialCentroids && <p>กำหนดให้ A (1, 2) และ C (3, 3) เป็น Centroid เริ่มต้นของกลุ่ม 1 และกลุ่ม 2 ตามลำดับ สำหรับข้อ 4–6</p>}
    {showUpdatedCentroids && <div className="assessment-table"><table>
      <caption>Centroid หลังจบรอบแรก · ใช้ตอบข้อ 10–11</caption>
      <thead><tr><th scope="col">กลุ่ม</th><th scope="col">Centroid ใหม่</th></tr></thead>
      <tbody><tr><th scope="row">กลุ่ม 1</th><td>(1.5, 2)</td></tr><tr><th scope="row">กลุ่ม 2</th><td>(6.5, 4.75)</td></tr></tbody>
    </table></div>}
  </div>;
}

async function loadResult(endpoint: string, options?: RequestInit) {
  const response = await fetch(endpoint, { cache: 'no-store', ...options });
  if (!response.ok) throw new Error('Assessment request failed');
  return (await response.json() as { result: Result | null }).result;
}

function Quiz({ mode, title, topic }: { mode: Mode; title: string; topic: QuizTopic }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>();
  const [lookup, setLookup] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const question = useRef<HTMLFieldSetElement>(null);
  const bank = topic.bank;
  const endpoint = `/api/assessment/${topic.api}/${mode}`;
  const total = bank.length;
  const count = Object.keys(answers).length;
  const [prompt, options] = bank[index];

  useEffect(() => {
    const controller = new AbortController();
    loadResult(endpoint, { signal: controller.signal }).then(setResult).catch(() => {
      if (!controller.signal.aborted) setLoadFailed(true);
    });
    return () => controller.abort();
  }, [endpoint, lookup]);

  async function submit() {
    if (saving || count !== total) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      setResult(await loadResult(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: bank.map((_, i) => answers[i]) }),
      }));
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  function changeQuestion(next: number) {
    setIndex(next);
    requestAnimationFrame(() => question.current?.focus({ preventScroll: true }));
  }

  return <>
    <Link className="assessment-back" to={`/quiz/${mode}/4`}>กลับไปเลือกหัวข้อ</Link>
    <h2>{topic.title}</h2>
    {loadFailed ? <div role="alert">
      <p>โหลดสถานะแบบทดสอบไม่ได้</p>
      <button className="button secondary" onClick={() => { setLoadFailed(false); setLookup(value => value + 1); }}>ลองอีกครั้ง</button>
    </div> : result === undefined ? <p role="status">กำลังโหลดแบบทดสอบ…</p>
      : result ? <div className="assessment-result" role="status">
        <Trophy aria-hidden="true"/><div><h3>บันทึกคะแนน{title}แล้ว</h3><p>ถูก {result.score} ข้อ · ผิด {total - result.score} ข้อ</p></div>
        <strong>{result.score} / {total}</strong>
      </div> : <>
        <div className="quiz-progress">
          <span>{title}</span><b>ตอบแล้ว {count} / {total} ข้อ</b>
          <progress className="progress-bar" aria-label="จำนวนข้อที่ตอบแล้ว" value={count} max={total}/>
        </div>
        {topic.api === 'agglomerative' && <AgglomerativeContext number={index + 1}/>}
        {topic.api === 'kmeans' && <CaseStudy key={index} index={index}/>}
        {topic.api === 'clustering' && index === 9 && <div className="assessment-context assessment-table"><table>
          <caption>ค่า Silhouette ของข้อมูล A–D</caption>
          <thead><tr><th scope="col">ข้อมูล</th><th scope="col">ค่า Silhouette</th></tr></thead>
          <tbody>{['0.80', '0.70', '0.90', '0.80'].map((value, i) => <tr key={i}><th scope="row">{'ABCD'[i]}</th><td>{value}</td></tr>)}</tbody>
        </table></div>}
        <fieldset ref={question} tabIndex={-1} className="question-card assessment-question" disabled={saving}>
          <legend>ข้อ {index + 1} / {total}</legend>
          <p id="assessment-prompt">{prompt}</p>
          <div className="choices" role="radiogroup" aria-labelledby="assessment-prompt">
            {options.map((option, i) => <label key={option} className={answers[index] === i ? 'chosen' : undefined}>
              <input type="radio" name={`assessment-${index}`} checked={answers[index] === i}
                onChange={() => setAnswers(previous => ({ ...previous, [index]: i }))}/>
              <span><b>{letters[i]}.</b> {option}{topic.api === 'agglomerative' && index === 11 && <DendrogramChoice index={i}/>}</span>
            </label>)}
          </div>
        </fieldset>
        <div className="quiz-actions assessment-actions">
          <button type="button" className="button secondary" disabled={saving || index === 0} onClick={() => changeQuestion(index - 1)}>ข้อก่อนหน้า</button>
          <button type="button" className="button secondary" disabled={saving || index === total - 1} onClick={() => changeQuestion(index + 1)}>ข้อถัดไป</button>
          <button type="button" className="button primary" disabled={saving || count !== total} onClick={submit}>{saving ? 'กำลังส่ง…' : 'ส่งคำตอบ'}</button>
        </div>
        {saveFailed && <p className="login-error" role="alert">ส่งคำตอบไม่สำเร็จ กรุณาลองอีกครั้ง</p>}
      </>}
  </>;
}
