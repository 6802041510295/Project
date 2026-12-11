import { useId, useState } from 'react';
import type { ComponentProps } from 'react';
import { BookOpen, Calculator, Lightbulb } from 'lucide-react';
import { Scatter } from './Charts';
import { centroidSteps, distanceSteps, wcssSteps } from './FormulaSteps';
import { coords } from './math';
import type { Point, Round } from './math';

type Topic = 'distance' | 'centroid' | 'wcss';
const topics = [
  { id: 'distance', label: 'ระยะ Euclidean' },
  { id: 'centroid', label: 'อัปเดต Centroid' },
  { id: 'wcss', label: 'คำนวณ WCSS' },
] as const;

const symbols: Record<Topic, { symbol: string; meaning: string }[]> = {
  distance: [
    { symbol: 'd', meaning: 'ระยะเส้นตรงจากจุดข้อมูลถึง Centroid มีหน่วยเป็นความยาวบนกราฟ' },
    { symbol: 'x₁', meaning: 'พิกัดแนวนอนของจุดข้อมูล ตัวเลขตัวแรกในวงเล็บของจุดที่เลือก' },
    { symbol: 'y₁', meaning: 'พิกัดแนวตั้งของจุดข้อมูล ตัวเลขตัวที่สองในวงเล็บของจุดที่เลือก' },
    { symbol: 'x₂', meaning: 'พิกัดแนวนอนของ Centroid ที่นำมาเปรียบเทียบ' },
    { symbol: 'y₂', meaning: 'พิกัดแนวตั้งของ Centroid ที่นำมาเปรียบเทียบ' },
    { symbol: 'Δ', meaning: 'ผลต่างของพิกัดในแกนเดียวกัน เช่น Δx = x₂ − x₁ เครื่องหมายบอกทิศทาง' },
    { symbol: '²', meaning: 'ยกกำลังสอง คือคูณตัวเลขด้วยตัวเอง เช่น (−2)² = 4' },
    { symbol: '√', meaning: 'รากที่สอง เช่น √25 = 5 เพราะ 5 × 5 = 25' },
  ],
  centroid: [
    { symbol: 'μⱼ', meaning: 'พิกัดใหม่ของ Centroid ของกลุ่ม j เกิดจากค่าเฉลี่ย X และค่าเฉลี่ย Y ของสมาชิก' },
    { symbol: 'Σ', meaning: 'บวกพิกัดของสมาชิกทุกจุดในกลุ่ม โดยคำนวณแต่ละแกนแยกกัน' },
    { symbol: 'xᵢ', meaning: 'พิกัดคู่ (X, Y) ของสมาชิกจุดที่ i' },
    { symbol: 'nⱼ', meaning: 'จำนวนสมาชิกของกลุ่ม j ใช้เป็นตัวหารในการเฉลี่ยพิกัด' },
    { symbol: 'K', meaning: 'จำนวนกลุ่มทั้งหมดที่ตั้งไว้ตอนเริ่ม' },
  ],
  wcss: [
    { symbol: 'WCSS', meaning: 'Within-Cluster Sum of Squares ผลรวมระยะทางกำลังสองของทุกจุดถึงศูนย์กลางกลุ่มตัวเอง' },
    { symbol: 'Σⱼ', meaning: 'บวกผลรวมของทุกกลุ่ม ตั้งแต่กลุ่ม 1 ถึง K' },
    { symbol: 'Σᵢ∈ⱼ', meaning: 'บวกระยะทางกำลังสองเฉพาะจุดที่เป็นสมาชิกของกลุ่ม j' },
    { symbol: 'xᵢ', meaning: 'พิกัดคู่ (X, Y) ของข้อมูลจุดที่ i' },
    { symbol: 'μⱼ', meaning: 'พิกัด Centroid ของกลุ่ม j ตามช่วงก่อนหรือหลังอัปเดตที่แสดง' },
    { symbol: '‖ · ‖²', meaning: 'ความยาวกำลังสอง คำนวณจาก (Δx)² + (Δy)² โดยใช้ค่าก่อนถอดราก' },
  ],
};

export const formulas: Record<Topic, string> = {
  distance: 'd = √[(x₂ − x₁)² + (y₂ − y₁)²]',
  centroid: 'μⱼ = Σᵢ∈ⱼ xᵢ ÷ nⱼ',
  wcss: 'WCSS = Σⱼ Σᵢ∈ⱼ ‖xᵢ − μⱼ‖²',
};
const introductions: Record<Topic, string> = {
  distance: 'K-Means วัดระยะเส้นตรงจากจุดข้อมูลถึง Centroid ทุกกลุ่ม เพื่อเลือกกลุ่มที่อยู่ใกล้ที่สุด',
  centroid: 'หลังจัดกลุ่ม ให้นำพิกัดของสมาชิกมาหาค่าเฉลี่ย เพื่อหาตำแหน่งที่ใช้แทนกลุ่มในรอบถัดไป',
  wcss: 'WCSS วัดความกระชับภายในกลุ่มจากกำลังสองของระยะทางจากทุกจุดถึง Centroid ของกลุ่มตัวเอง',
};

type ChartOptions = Pick<ComponentProps<typeof Scatter>, 'bounds' | 'onMovePoint' | 'onMoveCenter' | 'onDragStart'>;

type Props = {
  points: Point[];
  selected: number;
  onSelect: (index: number) => void;
  round: Round;
  phase: number;
  context: number;
  wcssAfter?: boolean;
  onInspect?: () => void;
  chartOptions?: ChartOptions;
};

type View = { context: number; topic: Topic; step: number; target?: number };
const initialView = (context: number, phase: number): View => ({
  context, topic: phase === 2 ? 'centroid' : phase === 3 ? 'wcss' : 'distance', step: 0,
});

export function FormulaKey({ topic }: { topic: Topic }) {
  const [active, setActive] = useState<string>();
  const id = useId();
  return <details className="km-formula-key">
    <summary>ความหมายของสัญลักษณ์</summary>
    <div className="km-symbols" role="group" aria-label="เลือกสัญลักษณ์ในสูตร">
      {symbols[topic].map(item => <button type="button" key={item.symbol} aria-pressed={active === item.symbol}
        aria-controls={id} onClick={() => setActive(item.symbol)}>{item.symbol}</button>)}
    </div>
    <p id={id} aria-live="polite">{symbols[topic].find(item => item.symbol === active)?.meaning ?? 'เลือกสัญลักษณ์เพื่อดูว่าหมายถึงอะไร'}</p>
  </details>;
}

export function FormulaExplorer({ points, selected, onSelect, round, phase, context, wcssAfter, onInspect, chartOptions }: Props) {
  const titleId = useId();
  const [saved, setView] = useState(() => initialView(context, phase));
  if (saved.context !== context) setView(initialView(context, phase));
  const { topic, step } = saved;
  const point = points[selected];
  const target = saved.target !== undefined && saved.target < round.centers.length ? saved.target : round.assigned[selected];
  function inspect(view: View) {
    onInspect?.();
    setView(view);
  }

  const updated = phase >= 2;
  const updatedWcss = wcssAfter ?? updated;
  const showsMean = topic === 'centroid';
  const showsWcss = topic === 'wcss';
  const lesson = showsMean ? centroidSteps(round, target)
    : showsWcss ? wcssSteps(point, selected, round, updatedWcss)
      : distanceSteps(point, round, selected, target);
  const active = lesson[Math.min(step, lesson.length - 1)];
  const animateMean = showsMean && (updated || step === 3);
  const showingUpdated = showsMean ? animateMean : showsWcss && updatedWcss;
  const centers = showingUpdated ? round.updated : round.centers;
  const previous = animateMean || (showsWcss && phase === 2) ? round.centers : undefined;
  const focusCenter = !showsMean && !showsWcss && step !== 5
    ? (step === 6 ? round.assigned[selected] : target) : undefined;
  const geometry = showsWcss ? { center: round.assigned[selected], legs: step === 1, diagonal: true } : undefined;
  const displayedCenter = geometry?.center ?? focusCenter;

  const caption = showsMean
    ? (animateMean ? 'วงแหวนเน้นสมาชิก ลูกศรชี้จาก Centroid เดิมไปยังค่าเฉลี่ยพิกัดใหม่' : 'วงแหวนเน้นสมาชิกของกลุ่มที่เลือก')
    : showsWcss ? `เส้นเน้นจุดที่เลือกกับ Centroid ของกลุ่มตัวเอง ${updatedWcss ? 'หลัง' : 'ก่อน'}อัปเดต`
      : step === 5 ? 'เส้นประเชื่อมจุดที่เลือกไปยัง Centroid ทุกตัวเพื่อเปรียบเทียบระยะ'
        : step === 6 ? 'เส้นประเข้มแสดงระยะถึง Centroid ที่ใช้จัดกลุ่ม'
          : 'เส้นประเข้มเชื่อมจุดข้อมูลกับ Centroid ที่ใช้แทนค่า';

  return <section className="km-formula-explorer" aria-labelledby={titleId}>
    <header className="km-formula-top">
      <div><h3 id={titleId}><Calculator size={18} aria-hidden="true"/> ที่มาของสูตรและตัวเลข</h3>
        <p>เลือกจุดบนกราฟ แล้วกดดูวิธีคิดจากพิกัดทีละขั้น</p></div>
      <div className="km-mode" role="group" aria-label="เลือกสูตรที่จะอธิบาย">{topics.map(item =>
        <button key={item.id} type="button" className="button secondary" aria-pressed={item.id === topic}
          onClick={() => inspect({ context, topic: item.id, step: 0 })}>{item.label}</button>)}</div>
    </header>
    {updated && topic === 'distance' && <p className="km-small">การจัดกลุ่มรอบนี้ใช้ Centroid ก่อนอัปเดต กราฟและสูตรระยะทางในส่วนนี้จึงอ้างอิงพิกัดชุดนั้น</p>}
    {phase < 2 && showsMean && <p className="km-small">ดูตัวอย่างการหาค่าเฉลี่ยจากผลจัดกลุ่มของรอบนี้</p>}
    {phase === 0 && showsWcss && <p className="km-small">ตัวอย่าง WCSS เริ่มต้นจากการสมมติจัดทุกจุดเข้ากลุ่มที่ใกล้ที่สุด</p>}
    <div className="km-formula-layout">
      <figure className="km-graph-card km-formula-plot">
        <Scatter {...chartOptions} label="กราฟพิกัดสำหรับอธิบายสูตร" points={points} centers={centers} previous={previous}
          groups={phase || showsMean || showsWcss ? round.assigned : undefined}
          selected={showsMean ? undefined : selected} onSelect={index => {
            onSelect(index);
            inspect({ context, topic, step: 0 });
          }} showDistances={topic === 'distance'} focusCenter={focusCenter} geometry={geometry} focusGroup={showsMean ? target : undefined}
          onMoveCenter={showingUpdated ? undefined : chartOptions?.onMoveCenter}/>
        <figcaption>{caption}<span className="km-legend">● จุดข้อมูล · × Centroid</span></figcaption>
        {displayedCenter !== undefined && <p className="km-graph-pair">จุด {point.id} {coords(point)} · C{displayedCenter + 1} {coords(centers[displayedCenter])}</p>}
      </figure>
      <section className="km-calculation km-formula-work" aria-label="การแทนค่าทีละขั้น">
        <p>{introductions[topic]}</p>
        <div className="km-formula">{formulas[topic]}</div>
        <FormulaKey key={topic} topic={topic}/>
        {!showsWcss && <label className="km-formula-select">{showsMean ? 'กลุ่มที่ใช้หาค่าเฉลี่ย' : 'Centroid ที่ใช้แทนค่า'}
          <select value={target} onChange={event => inspect({ context, topic, step: 0, target: Number(event.target.value) })}>
            {round.centers.map((center, i) => <option key={i} value={i}>C{i + 1} {coords(center)}</option>)}
          </select>
        </label>}
        <div className="km-formula-active" aria-live="polite">
          <p className="km-formula-count">ขั้น {Math.min(step + 1, lesson.length)} / {lesson.length}</p>
          <h4>{active.title}</h4>
          {active.example}
        </div>
        <div className="km-actions" aria-label="ขั้นคำนวณสูตร">
          <button type="button" className="button secondary" disabled={step <= 0} onClick={() => inspect({ ...saved, step: step - 1 })}>ย้อนขั้นสูตร</button>
          <button type="button" className="button primary" disabled={step >= lesson.length - 1} onClick={() => inspect({ ...saved, step: step + 1 })}>ขั้นสูตรถัดไป</button>
        </div>
      </section>
      <aside className="km-card km-formula-why" aria-label="เหตุผลของขั้นคำนวณ" aria-live="polite">
        <h4><Lightbulb size={18} aria-hidden="true"/> ทำไมต้องทำขั้นนี้</h4>
        <p>{active.reason}</p>
        <h4><BookOpen size={17} aria-hidden="true"/> นำผลนี้ไปใช้อย่างไร</h4>
        <p>{active.next}</p>
      </aside>
    </div>
  </section>;
}
