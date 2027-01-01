import { demoRequest } from '../demo';
import { useEffect, useRef, useState } from 'react';
import { ClipboardList, ChevronRight, Trophy } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { url, classificationUnit, kmeansPath, agglomerativePath, bayesPath, decisionTreePath, knnPath, neuralPath } from '../model';
import { questions } from './questions';
import { agglomerativeQuestions } from './agglomerativeQuestions';
import { clusteringQuestions } from './clusteringQuestions';
import { AgglomerativeContext, DendrogramChoice } from './AgglomerativeContext';
import { decisionTreeQuestions } from './decisionTreeQuestions';
import { DecisionTreeContext, decisionTreeContextQuestions } from './DecisionTreeContext';
import { knnQuestions } from './knnQuestions';
import { bayesQuestions } from './bayesQuestions';
import { neuralQuestions } from './neuralQuestions';
import { classificationQuestions } from './classificationQuestions';
import { emailRecords, practiceMatrix } from '../classification/math';
import { thresholdReview, trainingLoss } from '../neural/math';
import { parcels } from '../bayes/data';
import { fruits } from '../knn/data';
import { DataTable } from '../decisionTree/Visuals';
import './assessment.css';

const modes = [
  { id: 'pre', title: 'ก่อนเรียน', english: 'Pre-test' },
  { id: 'post', title: 'หลังเรียน', english: 'Post-test' },
] as const;
type Mode = typeof modes[number]['id'];
type Result = { score: number; submittedAt: string; correct?: number[]; selected?: number[] | null };
const topicRows = [
  { unit: '3', route: 'classification', title: 'การจำแนกประเภทข้อมูล', api: 'classification', bank: classificationQuestions },
  { unit: '3', route: '3.4.1', title: 'Decision Tree', api: 'decision-tree', bank: decisionTreeQuestions },
  { unit: '3', route: '3.4.2', title: 'Naïve Bayes', api: 'naive-bayes', bank: bayesQuestions },
  { unit: '3', route: '3.4.3', title: 'K-NN', api: 'knn', bank: knnQuestions },
  { unit: '3', route: '3.4.4', title: 'Neural Network', api: 'neural-network', bank: neuralQuestions },
  { unit: '4', route: 'clustering', title: 'การจัดกลุ่มข้อมูล (Clustering)', api: 'clustering', bank: clusteringQuestions },
  { unit: '4', route: '4.4.1', title: 'K-Means', api: 'kmeans', bank: questions },
  { unit: '4', route: '4.4.2', title: 'Agglomerative Clustering', api: 'agglomerative', bank: agglomerativeQuestions },
] as const;
type QuizTopic = typeof topicRows[number];
const assessmentUnits = [
  { id: '3', title: 'หน่วยที่ 3 การจำแนกประเภทข้อมูล (Classification)' },
  { id: '4', title: 'หน่วยที่ 4 การจัดกลุ่มข้อมูล (Clustering)' },
];

export function Assessment({ path }: { path: string }) {
  const [, , modeId, unit, topic, ...rest] = path.split('/');
  const mode = modes.find(item => item.id === modeId);
  const selectedTopic = topicRows.find(item => item.route === topic && item.unit === unit);
  if ((modeId && !mode) || (unit && !assessmentUnits.some(item => item.id === unit)) || (topic && !selectedTopic) || rest.length) {
    return <Navigate to="/quiz" replace/>;
  }
  return <section className={`panel assessment${mode ? '' : ' assessment-landing'}`} aria-labelledby="assessment-title">
    <header className="assessment-header">
      <span className="assessment-icon"><ClipboardList aria-hidden="true"/></span>
      <h1 id="assessment-title">แบบทดสอบ</h1>
    </header>
    {!mode && <p className="assessment-intro">เลือกแบบทดสอบก่อนเรียนหรือหลังเรียนเพื่อเริ่มประเมินความรู้</p>}
    <nav className="quiz-switch assessment-switch" aria-label="ประเภทแบบทดสอบ">
      {modes.map(item => <Link key={item.id} to={['', 'quiz', item.id, unit, topic].filter(part => part !== undefined).join('/')} aria-current={mode?.id === item.id ? 'page' : undefined}>
        <b>{item.title}</b><small>{item.english}</small>
      </Link>)}
    </nav>
    {mode && !topic && assessmentUnits.filter(item => !unit || item.id === unit).map(item => <section className="assessment-unit" key={item.id}>
      <h2>{item.title}</h2>
      <ul className="assessment-list">
        {topicRows.filter(row => row.unit === item.id).map(({ route, title, bank }) => <li key={route}>
          <Link to={`/quiz/${mode.id}/${item.id}/${route}`}>
            <strong>{title}</strong><span className="assessment-status">{bank.length} ข้อ <ChevronRight size={17} aria-hidden="true"/></span>
          </Link>
        </li>)}
      </ul>
    </section>)}
    {mode && selectedTopic && <Quiz key={path} mode={mode.id} title={mode.title} topic={selectedTopic}/>}
  </section>;
}

const letters = ['ก', 'ข', 'ค', 'ง'];
const customers = [
  ['A', 20, '1,000', 1, 2], ['B', 22, '1,000', 2, 2], ['C', 24, '1,500', 3, 3],
  ['D', 30, '2,000', 6, 4], ['E', 34, '3,000', 8, 6], ['F', 36, '3,000', 9, 6],
];
const customerTableQuestions = new Set([2, 4, 5, 6, 7, 8, 9, 10, 12, 15]);
const knnTableQuestions = new Set([3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15]);
const bayesTableQuestions = new Set([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15]);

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

function QuestionContext({topic,index}:{topic:QuizTopic;index:number}) {
  return <>
        {topic.api === 'classification' && index === 8 && <DataTable caption="ผลคัดกรองอีเมล" headers={['อีเมล', 'ผลจริง', 'ผลทำนาย']} rows={emailRecords}/>}
        {topic.api === 'classification' && index === 9 && <DataTable caption="ผลตรวจรอยร้าว" headers={['ผลทำนาย / ผลจริง', 'ร้าว', 'ไม่ร้าว']}
          rows={practiceMatrix.map((row, i) => [i === 0 ? 'ทายว่าร้าว' : 'ทายว่าไม่ร้าว', ...row])}/>}
        {topic.api === 'classification' && index === 11 && <DataTable caption="ผลตัวกรองอีเมล" headers={['ตัวกรอง', 'กักทั้งหมด', 'กักและเป็นสแปมจริง']} rows={[
          ['A', 26, 18], ['B', 14, 12],
        ]}/>}
        {topic.api === 'decision-tree' && <DecisionTreeContext index={index}/>}
        {topic.api === 'neural-network' && index === 7 && <DataTable caption="Loss ในแต่ละรอบ" headers={['รอบฝึก', 'ชุดฝึก', 'ชุดตรวจสอบ']} rows={trainingLoss}/>}
        {topic.api === 'neural-network' && index === 11 && <DataTable caption="ผลของแต่ละเกณฑ์บนชุดตรวจสอบ" headers={['เกณฑ์', 'ส่งตรวจทั้งหมด', 'ส่งตรวจและมีตำหนิจริง']}
          rows={thresholdReview.map(([threshold, sent, found]) => [threshold.toFixed(2), sent, found])}/>}
        {topic.api === 'naive-bayes' && bayesTableQuestions.has(index + 1) && <DataTable caption="ข้อมูลฝึกพัสดุ A–I" headers={[parcels.idLabel, ...parcels.axes, 'ผลจริง (คลาส)']} rows={parcels.samples}/>}
        {topic.api === 'knn' && knnTableQuestions.has(index + 1) && <DataTable caption="ข้อมูลฝึกและผลไม้ X" headers={['รายการ', ...fruits.axes, 'คลาส']}
          rows={[...fruits.rows.map(row => [row.id, ...row.values, row.label]), ['ผลไม้ X', ...fruits.query, 'ยังไม่ทราบ']]}/>}
        {topic.api === 'agglomerative' && <AgglomerativeContext number={index + 1}/>}
        {topic.api === 'kmeans' && <CaseStudy key={index} index={index}/>}
        {topic.api === 'clustering' && index === 9 && <div className="assessment-context assessment-table"><table>
          <caption>ค่า Silhouette ของข้อมูล A–D</caption>
          <thead><tr><th scope="col">ข้อมูล</th><th scope="col">ค่า Silhouette</th></tr></thead>
          <tbody>{['0.80', '0.70', '0.90', '0.80'].map((value, i) => <tr key={i}><th scope="row">{'ABCD'[i]}</th><td>{value}</td></tr>)}</tbody>
        </table></div>}
  </>;
}

function Review({topic,result}:{topic:QuizTopic;result:Result}) {
  const [wrongOnly,filter]=useState(false);
  const {correct,selected}=result;
  if(!correct) return null;
  return <section className="post-review">
    <div className="review-heading">
      <h3>เฉลยรายข้อ</h3>
      {selected && result.score<correct.length && <label><input type="checkbox" checked={wrongOnly} onChange={e=>filter(e.target.checked)}/> ดูเฉพาะข้อที่ผิด</label>}
    </div>
    {!selected && <p>ผลครั้งนี้บันทึกไว้เฉพาะคะแนนรวม จึงแสดงได้เฉพาะคำตอบที่ถูกต้อง</p>}
    {topic.bank.map(([prompt,options],i)=>{
      const choice=selected?.[i], right=correct[i], ok=choice===right;
      if(wrongOnly && ok)return null;
      const chart=topic.api==='agglomerative' && i===11;
      return <article className="review-item" key={i}>
        <div className="review-heading"><strong>ข้อ {i+1}</strong>
          {selected && <b className={ok?'review-ok':'review-miss'}>{ok?'✓ ถูก':'✕ ผิด'}</b>}
        </div>
        <p>{prompt}</p>
        {choice!==undefined && !ok && <div className="review-miss">คุณตอบ <b>{letters[choice]}.</b> {options[choice]}{chart && <DendrogramChoice index={choice}/>}</div>}
        <div className="review-ok">{ok?'คุณตอบถูก':'เฉลย'} <b>{letters[right]}.</b> {options[right]}{chart && <DendrogramChoice index={right}/>}</div>
        {(topic.api === 'classification' || topic.api === 'decision-tree' || topic.api === 'knn' || topic.api === 'naive-bayes' || topic.api === 'neural-network') && <p>{topic.bank[i][3]}</p>}
        {(topic.api==='kmeans' && (customerTableQuestions.has(i+1)||i===0||i===10) ||
          topic.api==='agglomerative' && [3,4,5,6,9,10,12,14].includes(i+1) ||
          topic.api==='clustering' && i===9 ||
          topic.api==='classification' && [8, 9, 11].includes(i) ||
          topic.api==='decision-tree' && decisionTreeContextQuestions.includes(i) ||
          topic.api==='knn' && knnTableQuestions.has(i+1) ||
          topic.api==='naive-bayes' && bayesTableQuestions.has(i+1) ||
          topic.api==='neural-network' && (i === 7 || i === 11)) &&
          <details><summary>ดูข้อมูลประกอบโจทย์</summary><QuestionContext topic={topic} index={i}/></details>}
      </article>;
    })}
  </section>;
}

async function loadResult(endpoint: string, options?: RequestInit) {
  const response = await demoRequest(endpoint, { cache: 'no-store', ...options });
  if (!response.ok) throw new Error('Assessment request failed');
  return (await response.json() as { result: Result | null }).result;
}

function Quiz({ mode, title, topic }: { mode: Mode; title: string; topic: QuizTopic }) {
  const location = useLocation();
  const isDecisionTree = topic.api === 'decision-tree';
  const isKnn = topic.api === 'knn';
  const isBayes = topic.api === 'naive-bayes';
  const isNeural = topic.api === 'neural-network';
  const isClassification = topic.api === 'classification';
  const nextClassification = isDecisionTree ? { path: bayesPath(), title: 'Naïve Bayes' }
    : isBayes ? { path: knnPath(), title: 'K-NN' }
    : isKnn ? { path: neuralPath(), title: 'Neural Network' }
    : isNeural ? { path: url('lessons', classificationUnit, '3.5'), title: 'Model Evaluation' }
    : undefined;
  const defaultLesson = isClassification ? url('lessons', classificationUnit) : isDecisionTree ? decisionTreePath() : isKnn ? knnPath() : isBayes ? bayesPath() : isNeural ? neuralPath() : topic.api === 'kmeans' ? kmeansPath() : topic.api === 'agglomerative' ? agglomerativePath() : url('lessons', 3);
  const reviewTarget = isClassification ? url('lessons', classificationUnit, '3.5', 'quiz', 'practice') : isDecisionTree ? decisionTreePath('practice') : isKnn ? knnPath('practice') : isBayes ? bayesPath('practice') : isNeural ? neuralPath('practice') : topic.api === 'kmeans' ? kmeansPath('video')
    : topic.api === 'agglomerative' ? agglomerativePath('video') : url('lessons',3,'4.1','video');
  const requested = location.state?.lesson;
  const target = typeof requested === 'string' && requested.startsWith('/lessons/') ? requested : defaultLesson;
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

  useEffect(()=>{
    if(result && mode==='post')document.getElementById('assessment-title')?.scrollIntoView({block:'start'});
  },[result,mode]);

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
    <Link className="assessment-back" to={`/quiz/${mode}/${topic.unit}`}>กลับไปเลือกหัวข้อ</Link>
    <h2>{topic.title}</h2>
    {loadFailed ? <div role="alert">
      <p>โหลดสถานะแบบทดสอบไม่ได้</p>
      <button className="button secondary" onClick={() => { setLoadFailed(false); setLookup(value => value + 1); }}>ลองอีกครั้ง</button>
    </div> : result === undefined ? <p role="status">กำลังโหลดแบบทดสอบ…</p>
      : result ? <><div className="assessment-result" role="status">
        <Trophy aria-hidden="true"/><div><h3>บันทึกคะแนน{title}แล้ว</h3><p>ถูก {result.score} ข้อ · ผิด {total - result.score} ข้อ</p></div>
        <strong>{result.score} / {total}</strong>
        {mode === 'post' && <Link className="button primary" replace to={reviewTarget}>{isClassification ? 'กลับไปฝึกประเมินแบบจำลอง' : isDecisionTree || isKnn || isBayes || isNeural ? `กลับไปฝึก ${topic.title}` : 'ไปดูวิดีโอ'}</Link>}
        {mode === 'pre' && <Link className="button primary" replace to={target}>เริ่มเรียน {topic.title}</Link>}
      </div>
      {mode === 'post' && nextClassification && <div><Link className="button secondary" to={nextClassification.path}>เรียนต่อ · {nextClassification.title} <ChevronRight size={17} aria-hidden="true"/></Link></div>}
      {mode==='post' && <Review topic={topic} result={result}/>}
      </> : <>
        {mode==='post' && <p className="assessment-intro">ใช้ข้อสอบชุดเดียวกับก่อนเรียน ส่งคำตอบแล้วดูเฉลยรายข้อได้</p>}
        {mode === 'pre' && <p className="assessment-intro">ตอบให้ครบ {total} ข้อแล้วกดส่งคำตอบ ทำครั้งเดียว ไม่มีคะแนนขั้นต่ำ</p>}
        <div className="quiz-progress">
          <span>{title}</span><b>ตอบแล้ว {count} / {total} ข้อ</b>
          <progress className="progress-bar" aria-label="จำนวนข้อที่ตอบแล้ว" value={count} max={total}/>
        </div>
        <QuestionContext topic={topic} index={index}/>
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
