import { useEffect, useState } from 'react';
import { ChartScatter, Check, RotateCcw } from 'lucide-react';
import { run } from '../kmeans/math';
import './clustering.css';

const clusterNames = ['กลุ่ม 1', 'กลุ่ม 2', 'กลุ่ม 3'];
// A grouping stays the same when the three colors are renamed.
const colorOrders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

type GroupingReview = { missing: number } | { revisit: string[] };

function checkGrouping(painted: Record<string, number>): GroupingReview {
  const missing = points.filter(point => painted[point.id] === undefined).length;
  if (missing) return { missing };

  const differences = colorOrders.map(order =>
    points.filter(point => painted[point.id] !== order[point.group]).map(point => point.id));
  return { revisit: differences.reduce((fewest, ids) => ids.length < fewest.length ? ids : fewest) };
}

const monthlyPurchases = [
  [1, 240], [2, 380], [3, 175], [4, 510], [5, 460], [6, 610], [2, 760],
  [4, 950], [5, 1170], [6, 875], [7, 1030], [9, 1180], [7, 1380],
  [8, 540], [9, 710], [10, 320], [11, 690], [12, 570], [13, 810], [11, 1090],
  [1, 485], [2, 205], [3, 610], [4, 275], [5, 325], [6, 190], [7, 460],
  [1, 1090], [2, 935], [3, 820], [4, 1250], [5, 665], [6, 990], [7, 1190],
  [8, 270], [9, 405], [10, 770], [11, 520], [12, 860], [13, 410],
  [1, 750], [2, 570], [3, 465], [4, 675], [5, 830], [6, 420], [7, 705],
  [3, 1370], [4, 1090], [5, 1010], [6, 755], [7, 905], [8, 1130], [9, 1350],
  [8, 790], [9, 915], [10, 595], [11, 350], [12, 1000], [13, 650],
];
const customers = monthlyPurchases.map(([visits, spending], i) => (
  { id: String(i + 1), x: visits / 14, y: spending / 1500 }
));
const customerResult = run(customers, [customers[1], customers[8], customers[16]]).at(-1)!;
const chartX = (value: number) => 100 * value;
const chartY = (value: number) => 100 * (1 - value);

// Clip each region to the points closer to its centroid than to either other centroid.
function customerRegion(index: number) {
  type Vertex = { x: number; y: number };
  const center = customerResult.updated[index];
  let region: Vertex[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  customerResult.updated.forEach((other, i) => {
    if (i === index) return;
    const side = ({ x, y }: Vertex) => 2 * (x * (other.x - center.x) + y * (other.y - center.y))
      - (other.x ** 2 + other.y ** 2 - center.x ** 2 - center.y ** 2);
    region = region.flatMap((a, j) => {
      const b = region[(j + 1) % region.length];
      const from = side(a), to = side(b);
      const vertices = from <= 0 ? [a] : [];
      if ((from <= 0) !== (to <= 0)) {
        const fraction = from / (from - to);
        vertices.push({ x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction });
      }
      return vertices;
    });
  });
  return region.map(point => `${chartX(point.x)},${chartY(point.y)}`).join(' ');
}
const customerRegions = customerResult.updated.map((_, i) => customerRegion(i));

// Two examples per group, drawn from the same 60 customers.
const points = [0, 1, 7, 8, 16, 17].map((index, i) => ({
  ...customers[index], index, group: customerResult.assigned[index], id: String.fromCharCode(65 + i),
}));
const markedCustomers = new Map(points.map(point => [point.index, point]));

function CustomerPlot({ label, stage = 0, painted, selected, reviewPoints, onPick, pair, pairCorrect, focusGroup, showSamples = false }: {
  label: string;
  stage?: number;
  painted?: Record<string, number>;
  selected?: string[];
  reviewPoints?: string[];
  onPick?: (id: string) => void;
  pair?: readonly [number, number];
  pairCorrect?: boolean;
  focusGroup?: number;
  showSamples?: boolean;
}) {
  return <div className="cl-scatter cl-customer-scatter cl-work-plot" role={onPick ? 'group' : 'img'} aria-label={label}>
    <span className="cl-axis-y">ยอดซื้อ (บาท)</span>
    <div className="cl-plot">
      <svg className="cl-customer-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {customerRegions.slice(0, stage).map((vertices, i) => <polygon className="cl-customer-region" key={i}
          points={vertices} data-tone={i} data-dimmed={focusGroup !== undefined && i !== focusGroup ? 'true' : undefined}
          vectorEffect="non-scaling-stroke"/>)}
      </svg>
      {pair && <svg className="cl-customer-links cl-pair-line" data-correct={pairCorrect} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" key={pair.join('-')}>
        <line x1={chartX(points[pair[0]].x)} y1={chartY(points[pair[0]].y)} x2={chartX(points[pair[1]].x)} y2={chartY(points[pair[1]].y)}
          pathLength={1} vectorEffect="non-scaling-stroke"/>
      </svg>}
      {[500, 1000, 1500].map(value => <span className="cl-tick-y" key={value} style={{ top: chartY(value / 1500) + '%' }}>{value.toLocaleString('en-US')}</span>)}
      {[0, 3, 6, 9, 12].map(value => <span className="cl-tick-x" key={value} style={{ left: chartX(value / 14) + '%' }}>{value}</span>)}
      {customers.map((point, i) => {
        const assigned = customerResult.assigned[i];
        const sample = showSamples ? markedCustomers.get(i) : undefined;
        const tone = assigned < stage ? assigned : sample && painted?.[sample.id];
        const needsReview = sample && reviewPoints?.includes(sample.id);
        const props = {
          className: sample ? 'cl-point cl-lettered cl-customer-sample' : 'cl-point',
          'data-tone': tone,
          'data-revealing': stage > 0 && stage < 4 && assigned === stage - 1 ? 'true' : undefined,
          'data-dimmed': (showSamples && !sample) || (focusGroup !== undefined && assigned !== focusGroup) ||
            (pair && (!sample || !selected?.includes(sample.id))) ? 'true' : undefined,
          style: { left: chartX(point.x) + '%', top: chartY(point.y) + '%' },
        };
        return sample && onPick
          ? <button key={point.id} type="button" {...props} aria-pressed={selected?.includes(sample.id)}
            aria-label={`จุด ${sample.id} · ${tone === undefined ? 'ยังไม่ได้จัดกลุ่ม' : clusterNames[tone]}`}
            onClick={() => onPick(sample.id)}>
            {sample.id}
            {tone !== undefined && <span key={tone} className="cl-assignment-pulse" aria-hidden="true"/>}
            {needsReview && <span className="cl-point-review" aria-label="ลองทบทวน">!</span>}
          </button>
          : <span key={point.id} {...props} aria-hidden="true">{sample?.id}</span>;
      })}
      {!showSamples && customerResult.updated.slice(0, stage).map((center, i) =>
        <span key={i} className="cl-customer-center" data-tone={i} aria-hidden="true"
          data-dimmed={focusGroup !== undefined && i !== focusGroup ? 'true' : undefined}
          style={{ left: chartX(center.x) + '%', top: chartY(center.y) + '%' }}>+<small>กลุ่ม {i + 1}</small></span>)}
    </div>
    <span className="cl-axis-x">จำนวนครั้งที่ซื้อ</span>
  </div>;
}


function CustomerGrouping() {
  const [stage, setStage] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  useEffect(() => {
    if (stage < 1 || stage >= 4) return;
    const timer = window.setTimeout(() => setStage(stage + 1), 820);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const group = stage > 0 && stage < 4 ? stage - 1 : null;
  return <figure className="cl-figure cl-explorer">
    <div className="cl-demo-header">
      <div><h4>พฤติกรรมซื้อของลูกค้า</h4><p>ข้อมูลจำลอง {customers.length} คน · คนละ 1 จุด · ช่วงเวลา 1 เดือน</p></div>
      <div className="cl-switch cl-demo-switch" role="group" aria-label="เปรียบเทียบก่อนและหลังจัดกลุ่ม">
        <button type="button" aria-pressed={stage === 0} onClick={() => { setStage(0); setFocus(null); }}>ก่อนจัดกลุ่ม</button>
        <button type="button" aria-pressed={stage > 0} disabled={stage > 0 && stage < 4} onClick={() => {
          setFocus(null);
          setStage(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 4 : 1);
        }}>{stage === 4 ? 'เล่นการจัดกลุ่มซ้ำ' : 'จัดกลุ่มข้อมูล'}</button>
      </div>
    </div>
    <div className="cl-demo-layout">
    <CustomerPlot label="กราฟลูกค้า 60 คน แกนนอนคือจำนวนครั้งที่ซื้อ แกนตั้งคือยอดซื้อในหนึ่งเดือน" stage={stage} focusGroup={focus ?? undefined}/>
    <figcaption aria-live="polite" className="cl-demo-guide"><ChartScatter size={21} aria-hidden="true"/>
      <strong>{stage === 0 ? 'สังเกตจุดก่อนกด' : stage === 4 ? 'เทียบสมาชิกแต่ละกลุ่ม' : 'กำลังเผยกลุ่ม'}</strong>
      <span>
      {group !== null ? `กำลังแสดงสมาชิกกลุ่ม ${group + 1} จาก 3` : stage === 4
        ? 'พื้นสีและเส้นขอบช่วยให้เห็นเขตของแต่ละกลุ่ม กดการ์ดด้านล่างเพื่อเน้นกลุ่มเดียว พิกัดลูกค้ายังอยู่ที่เดิม'
        : 'ลองเดาว่าจุดใดน่าจะอยู่ด้วยกัน แล้วกดจัดกลุ่มข้อมูลเพื่อดูผล'}</span>
    </figcaption>
    </div>
    {stage === 4 && <div className="cl-customer-legend" role="group" aria-label="เลือกกลุ่มที่ต้องการเน้น">
      {customerResult.groups.map((members, i) => {
        const center = customerResult.updated[i];
        return <button type="button" key={i} data-tone={i} aria-pressed={focus === i}
          onClick={() => setFocus(focus === i ? null : i)}>
          <strong><i aria-hidden="true"/>กลุ่ม {i + 1} · {members.length} คน</strong>
          <span>เฉลี่ย {(center.x * 14).toFixed(1)} ครั้ง · {Math.round(center.y * 1500).toLocaleString('en-US')} บาท</span>
        </button>;
      })}
    </div>}
  </figure>;
}

function BeforeAfter() {
  return <section className="cl-card cl-feature" aria-labelledby="cl-definition">
    <div className="cl-card-head">
      <div>
        <h3 id="cl-definition">Clustering คืออะไร?</h3>
        <p><strong>Clustering เป็น Unsupervised Learning</strong> หรือการเรียนรู้แบบไม่มีผู้สอน ระบบจัดข้อมูลที่คล้ายกันให้อยู่กลุ่มเดียวกัน โดยเริ่มจากข้อมูลที่ยังไม่มีป้ายกำกับกลุ่ม</p>
      </div>
    </div>
    <CustomerGrouping/>
    <LearningComparison/>
  </section>;
}

type Sample = (typeof points)[number];

function CustomerDetails({ point }: { point: Sample }) {
  const [visits, spending] = monthlyPurchases[point.index];
  return <>
    <strong>ลูกค้า {point.id}</strong>
    <span>ซื้อ {visits} ครั้ง</span>
    <span>ยอดซื้อ {spending.toLocaleString('en-US')} บาท</span>
  </>;
}

function LearningComparison() {
  const [mode, setMode] = useState<'classification' | 'clustering'>('classification');
  const [revealed, setRevealed] = useState(false);
  const [prediction, setPrediction] = useState<boolean>();
  const examples = [points[0], points[1], points[2], points[4]];
  const repeats = [true, false, true, false];
  const known = examples.slice(0, 3);
  return <section className="cl-learning-comparison" aria-labelledby="cl-comparison">
    <h4 id="cl-comparison">มีเฉลยกับไม่มีเฉลย ต่างกันอย่างไร?</h4>
    <div className="cl-explorer cl-workshop">
      <div className="cl-switch" role="group" aria-label="มุมมองข้อมูลลูกค้า">
        <button type="button" aria-pressed={mode === 'classification'} onClick={() => { setMode('classification'); setRevealed(false); setPrediction(undefined); }}>Classification</button>
        <button type="button" aria-pressed={mode === 'clustering'} onClick={() => { setMode('clustering'); setRevealed(false); setPrediction(undefined); }}>Clustering</button>
      </div>
      {mode === 'classification' ? <>
        <h5>ใครจะกลับมาซื้อซ้ำ?</h5>
        <p>เรียนจากข้อมูลที่มีเฉลย เช่น ใช้ประวัติลูกค้าที่รู้แล้วว่าใครซื้อซ้ำ เพื่อฝึกทำนายว่าลูกค้ารายใหม่จะซื้อซ้ำไหม</p>
      </> : <>
        <h5>ใครมีพฤติกรรมซื้อคล้ายกัน?</h5>
        <p>ค้นหารูปแบบจากข้อมูลที่ไม่มีเฉลย เช่น ใช้ Clustering จัดกลุ่มลูกค้าตามความถี่และยอดซื้อ โดยยังไม่มีป้ายว่าลูกค้าคนไหนอยู่กลุ่มใด</p>
      </>}
      <div className="cl-workshop-cards" aria-live="polite">
        {(mode === 'clustering' && revealed ? [...examples].sort((a, b) => a.group - b.group) : examples).map(point => {
          const i = examples.indexOf(point);
          return <div key={point.id} className="cl-workshop-customer" data-tone={mode === 'clustering' && revealed ? point.group : undefined}>
            <CustomerDetails point={point}/>
            {mode === 'classification' && revealed && <small>{i < known.length ? repeats[i] ? 'ซื้อซ้ำ' : 'ไม่ซื้อซ้ำ'
              : prediction === undefined ? 'ลองทายลูกค้ารายนี้' : 'ประวัติจำลอง: ไม่ซื้อซ้ำ'}</small>}
            {mode === 'clustering' && revealed && <small>{clusterNames[point.group]}</small>}
          </div>;
        })}
      </div>
      <button type="button" className="button secondary" aria-pressed={revealed} onClick={() => { setRevealed(!revealed); setPrediction(undefined); }}>
        {revealed ? 'กลับไปดูข้อมูลเดิม' : mode === 'classification' ? 'เปิดป้ายกำกับจากประวัติจำลอง' : 'ดูว่าลูกค้าเข้ากลุ่มไหน'}
      </button>
      {mode === 'classification' && revealed && <div className="cl-workshop-check">
        <p>ลองทายว่า ลูกค้า {examples[3].id} จะกลับมาซื้อซ้ำไหม</p>
        <div className="cl-actions" role="group" aria-label="ทายการซื้อซ้ำ">
          {[true, false].map(choice => <button type="button" className="button secondary" key={String(choice)}
            aria-pressed={prediction === choice} onClick={() => setPrediction(choice)}>{choice ? 'ซื้อซ้ำ' : 'ไม่ซื้อซ้ำ'}</button>)}
        </div>
        {prediction !== undefined && <p role="status">{prediction ? 'คำทำนายต่างจาก' : 'คำทำนายตรงกับ'}ผลจำลอง ลูกค้ารายนี้ไม่กลับมาซื้อซ้ำ</p>}
      </div>}
    </div>
  </section>;
}

const reference = points[0];
const candidates = [points[4], points[1]];
const principleComparison = candidates.map(point => {
  const [visits, spending] = monthlyPurchases[point.index];
  const [refVisits, refSpending] = monthlyPurchases[reference.index];
  return { point, visits: Math.abs(visits - refVisits), spending: Math.abs(spending - refSpending),
    distance: Math.hypot(point.x - reference.x, point.y - reference.y) };
});
const nearer = principleComparison.reduce((first, second) => first.distance <= second.distance ? first : second);

function ClusterPrinciple() {
  const [guess, setGuess] = useState<Sample>();
  const correct = guess === nearer.point;
  return <section className="cl-card" aria-labelledby="cl-principle">
    <div className="cl-card-head"><div>
      <h3 id="cl-principle">หลักการจัดกลุ่ม</h3>
      <p>ข้อมูลที่คล้ายกันอยู่กลุ่มเดียวกัน ส่วนข้อมูลที่แตกต่างกันถูกแยกออกจากกัน</p>
    </div></div>
    <div className="cl-explorer cl-workshop">
      <h4>ลูกค้า {reference.id} คล้ายใครมากกว่า?</h4>
      <div className="cl-workshop-cards">
        <div className="cl-workshop-customer cl-reference-card"><CustomerDetails point={reference}/><small>ลูกค้าที่ใช้เทียบ</small></div>
        {candidates.map(point => <button type="button" className="cl-workshop-customer" key={point.id} aria-pressed={guess === point}
          onClick={() => setGuess(point)}><CustomerDetails point={point}/><small>เลือก {point.id}</small></button>)}
      </div>
      {guess && <>
        <p className="cl-principle-note" role="status" data-correct={correct}>
          <strong>{correct ? 'ถูกต้อง' : 'คู่นี้อยู่ไกลกว่า'} · {reference.id} ↔ {guess.id}</strong>
          {' · '}ลูกค้า {nearer.point.id} คล้ายลูกค้า {reference.id} มากกว่า
        </p>
        <div className="cl-comparison-results">
          {principleComparison.map(({ point, visits, spending }) => <div key={point.id} data-tone={point === nearer.point ? 0 : undefined}>
            <strong>{reference.id} ↔ {point.id}</strong><span>ต่างกัน {visits} ครั้ง · {spending.toLocaleString('en-US')} บาท</span>
          </div>)}
        </div>
        <CustomerPlot label={`เส้นเชื่อมลูกค้า ${reference.id} กับ ${guess.id} · ${correct ? 'คู่ที่ใกล้กว่า' : 'คู่ที่ไกลกว่า'}`}
          pair={[points.indexOf(reference), points.indexOf(guess)]} pairCorrect={correct} selected={[reference.id, guess.id]} showSamples/>
        <button type="button" className="button secondary" onClick={() => setGuess(undefined)}>ลองทายใหม่</button>
      </>}
    </div>
    <p className="cl-note">เริ่มจัดกลุ่มได้โดยไม่ต้องตั้งชื่อไว้ล่วงหน้า ผู้วิเคราะห์จึงใช้ความรู้ในงานเพื่อตีความและตั้งชื่อกลุ่มที่พบ</p>
    <details className="cl-more">
      <summary>อ่านเพิ่มเติม</summary>
      <p>การจัดกลุ่มไม่มีเฉลยให้เทียบโดยตรง จึงต้องใช้ค่าสถิติและความรู้ในงานช่วยประเมินความเหมาะสม เช่น ดูอายุและยอดซื้อของสมาชิกก่อนตั้งชื่อกลุ่มลูกค้า</p>
    </details>
  </section>;
}

function GroupingPractice() {
  const [selected, setSelected] = useState<string[]>([]);
  const [assigned, setAssigned] = useState<Record<string, number>>({});
  const [review, setReview] = useState<GroupingReview>();
  const count = Object.keys(assigned).length;
  const compared = review && 'revisit' in review;
  const toggle = (id: string) => setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  function assign(group: number) {
    setAssigned(previous => ({ ...previous, ...Object.fromEntries(selected.map(id => [id, group])) }));
    setSelected([]);
    setReview(undefined);
  }

  return <section className="cl-card" aria-labelledby="cl-practice">
    <div className="cl-card-head"><div>
      <h3 id="cl-practice">ลองจัดกลุ่มด้วยตัวเอง</h3>
      <p>จัดลูกค้า 6 คนเป็น 3 กลุ่มจากจำนวนครั้งที่ซื้อและยอดซื้อ แตะการ์ดแล้วกดกลุ่มที่ต้องการ จะเลือกหลายใบหรือย้ายกลุ่มก็ได้</p>
    </div></div>
    <div className="cl-explorer cl-workshop">
      <div className="cl-practice-layout">
        <div className="cl-workshop-cards" role="group" aria-label="เลือกการ์ดลูกค้า">
          {points.map(point => <button type="button" key={point.id} className="cl-workshop-customer" data-tone={assigned[point.id]}
            aria-pressed={selected.includes(point.id)} onClick={() => toggle(point.id)}>
            <CustomerDetails point={point}/>
            <small>{assigned[point.id] === undefined ? 'ยังไม่เข้ากลุ่ม' : clusterNames[assigned[point.id]]}</small>
          </button>)}
        </div>
        <figure className="cl-practice-graph">
          <figcaption>กราฟกลุ่มที่คุณจัด</figcaption>
          <CustomerPlot label="กราฟสำหรับเลือกจุดลูกค้า" painted={assigned} selected={selected} onPick={toggle} showSamples/>
        </figure>
      </div>
      <p className="cl-selection-status" role="status">{selected.length ? `เลือก ${selected.join(', ')} · กดกลุ่มเพื่อส่งเข้า`
        : `จัดกลุ่มแล้ว ${count} จาก ${points.length} คน`}</p>
      <div className="cl-group-trays" role="group" aria-label="ส่งลูกค้าเข้ากลุ่ม">
        {clusterNames.map((name, group) => {
          const members = points.filter(point => assigned[point.id] === group);
          return <button key={name} type="button" data-tone={group} disabled={!selected.length} onClick={() => assign(group)}>
            <strong>{name} · {members.length} คน</strong>
            <span className="cl-tray-members">{members.length ? members.map(({ id }) => <b key={id}>{id}</b>) : 'ยังไม่มีสมาชิก'}</span>
          </button>;
        })}
      </div>
      <div className="cl-actions">
        <button type="button" className="button primary" onClick={() => setReview(checkGrouping(assigned))}><Check size={16} aria-hidden="true"/> ตรวจคำตอบ</button>
        <button type="button" className="button secondary" onClick={() => { setSelected([]); setAssigned({}); setReview(undefined); }}><RotateCcw size={16} aria-hidden="true"/> เริ่มใหม่</button>
      </div>
      {review && <p className="cl-practice-result" role="status" data-correct={compared && review.revisit.length === 0}>
        {'missing' in review ? `ยังเหลือ ${review.missing} คน ส่งเข้ากลุ่มให้ครบก่อนตรวจคำตอบ`
          : review.revisit.length === 0 ? 'สมาชิกตรงกับผลตัวอย่างครบทั้ง 6 คน'
            : `ลองเทียบจุด ${review.revisit.join(', ')} กับพื้นที่สีบนกราฟ แล้วกลับไปย้ายกลุ่มได้`}
      </p>}
      {compared && <div className="cl-practice-reveal">
        <h4>ดูผลตัวอย่างบนกราฟลูกค้าเดิม</h4>
        <CustomerPlot label="ผลจัดกลุ่มลูกค้า 6 คนบนกราฟเดิม" stage={4} showSamples/>
      </div>}
    </div>
  </section>;
}

export function ClusteringConcepts() {
  return <div className="cl-lesson">
    <BeforeAfter/>
    <ClusterPrinciple/>
    <GroupingPractice/>
    <p className="cl-source">อ้างอิง ใบเนื้อหาการจัดกลุ่มข้อมูล (Clustering) หัวข้อความหมาย · กราฟเป็นตัวอย่างประกอบการเรียน</p>
  </div>;
}
