import { useMemo, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { PointEditor, customerCountLimit } from './PointEditor';
import KMeansPractice from './Practice';
import WorkedExample from './WorkedExample';
import { coords, format, run } from './math';
import type { Point, Position } from './math';

import { datasets, type Dataset } from './practiceData';
import { useLocation } from 'react-router-dom';
import { ShoppingBasket, Store, BookOpen, MapPin } from 'lucide-react';
const icons = [ShoppingBasket, Store, BookOpen, MapPin];
const defaultDataset = datasets[0];
const maxPracticeK = 6;

function startingCenters(points: Point[], seedIndices: number[], k: number): Position[] {
  const orderedIndices = [...new Set([...seedIndices, ...points.keys()])];
  return orderedIndices.slice(0, k).map(index => {
    const { x, y } = points[index];
    return { x, y };
  });
}

export function KMeansLab() {
  const practiceButton = useRef<HTMLButtonElement>(null);
  const graphCard = useRef<HTMLDivElement>(null);
  const directPractice = useLocation().pathname.endsWith('/lab/practice');
  const [mode, setMode] = useState<'guided' | 'practice'>(directPractice ? 'practice' : 'guided');
  const [dataset, setDataset] = useState(defaultDataset);
  const [edited, setEdited] = useState(false);
  const [points, setPoints] = useState(defaultDataset.points);
  const [seeds, setSeeds] = useState(() => startingCenters(defaultDataset.points, defaultDataset.seedIndices, defaultDataset.defaultK));
  const [editorVersion, setEditorVersion] = useState(0);
  const [practiceVersion, setPracticeVersion] = useState(0);
  const [pointEdit, setPointEdit] = useState<{ index: number; position?: Position }>();
  const [pointNotice, setPointNotice] = useState('');
  const rounds = useMemo(() => run(points, seeds), [points, seeds]);

  function restartPractice() {
    setPracticeVersion(value => value + 1);
  }

  function loadDataset(next: Dataset) {
    setPoints(next.points);
    setDataset(next);
    setEdited(false);
    setPointEdit(undefined);
    setPointNotice('');
    setSeeds(startingCenters(next.points, next.seedIndices, next.defaultK));
    setEditorVersion(value => value + 1);
    restartPractice();
  }

  function moveCenter(index: number, position: Position) {
    setSeeds(current => current.map((center, i) => i === index ? position : center));
    restartPractice();
  }

  function savePoint(index: number, position: Position) {
    setPoints(current => {
      if (index === current.length) {
        const id = index < 26 ? String.fromCharCode(65 + index) : `P${index + 1}`;
        return [...current, { id, ...position }];
      }
      return current.map((point, i) => i === index ? { ...point, ...position } : point);
    });
    setPointEdit(undefined);
    setEdited(true);
    restartPractice();
  }

  function startPickingPoint(index: number) {
    setPointEdit({ index });
    setPointNotice('');
    graphCard.current?.scrollIntoView({ block: 'start' });
    graphCard.current?.focus({ preventScroll: true });
  }

  function savePickedPoint() {
    if (!pointEdit?.position) return;
    const { index, position } = pointEdit;
    setPointNotice(index === points.length ? `เพิ่มจุดที่ ${coords(position)} แล้ว`
      : `ย้ายจุด ${points[index].id} ไปที่ ${coords(position)} แล้ว`);
    savePoint(index, position);
  }

  return <section id="chapter-lab" className="panel chapter-activity km-block km-lab" aria-labelledby="km-lab-title">
    <header className="km-lab-heading">
      <FlaskConical size={23} aria-hidden="true"/>
      <div>
        <h2 id="km-lab-title">Interactive K-Means Playground</h2>
        <p>{mode === 'guided' ? 'ดูวิธีจัดกลุ่มข้อมูล A–I ตามลำดับ' : `${dataset.label} · ${points.length} จุด · K = ${seeds.length}`}</p>
      </div>
    </header>
    <div className="km-mode" role="group" aria-label="โหมดการทดลอง">
      <button className="button secondary" type="button" aria-pressed={mode === 'guided'} onClick={() => {
        setPointEdit(undefined);
        setPointNotice('');
        setMode('guided');
      }}>เรียนรู้ทีละขั้น</button>
      <button className="button secondary" type="button" ref={practiceButton} aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>แบบฝึกหัด</button>
    </div>
    <div hidden={mode !== 'guided'}>
      <WorkedExample active={mode === 'guided'} onPractice={() => {
        setMode('practice');
        practiceButton.current?.focus();
      }}/>
    </div>
    {mode === 'practice' && <>
      <section className="km-picker" aria-labelledby="km-choose">
        <h3 id="km-choose">เลือกชุดข้อมูลเพื่อฝึกคำนวณ</h3>
        <div className="km-datasets">{datasets.map((item,i)=>{
          const Icon = icons[i];
          return <button type="button" key={item.id} aria-pressed={dataset.id===item.id}
            onClick={()=>{ if(dataset.id!==item.id) loadDataset(item); }}>
            <Icon size={22} aria-hidden="true"/>
            <strong>{item.label}</strong>
            <span>{item.points.length} จุด · K = {item.defaultK}</span>
          </button>;
        })}</div>
        <p className="km-small">การเปลี่ยนชุดจะเริ่มรอบแรกด้วยค่า K และจุดเริ่มต้นของชุดใหม่ คำตอบและจุดที่แก้ไขไว้จะถูกล้าง</p>
      </section>
      <section className="km-card km-customer-context" aria-labelledby="km-customer-title">
        <h3 id="km-customer-title" aria-live="polite">{dataset.label} · {edited ? 'ข้อมูลที่แก้ไขเอง' : 'ข้อมูลจำลอง'}</h3>
        <p>{dataset.task}</p>
        <dl className="km-customer-axes">
          <div><dt>X</dt><dd>{dataset.xLabel}</dd></div>
          <div><dt>Y</dt><dd>{dataset.yLabel}</dd></div>
        </dl>
        {dataset.id==='mall' && <p>ตัวอย่าง A อายุ 20 ปี ยอดซื้อ 1,000 บาท ได้ X = (20 − 18) ÷ 2 = 1 และ Y = 1,000 ÷ 500 = 2 ใช้พิกัดที่ปรับสเกลแล้วในการคำนวณและแก้ไขจุด</p>}
        <details className="km-editor" key={dataset.id} open>
          <summary>ตารางข้อมูลและพิกัดที่ใช้คำนวณ</summary>
          <table className="km-customer-table">
            <thead><tr><th scope="col">{dataset.subject}</th><th scope="col">{dataset.id==='mall'?'อายุ (ปี)':dataset.xLabel}</th><th scope="col">{dataset.id==='mall'?'ยอดซื้อ (บาท)':dataset.yLabel}</th><th scope="col">(X, Y)</th></tr></thead>
            <tbody>{points.map(point => <tr key={point.id}>
              <th scope="row">{point.id}</th><td>{format(dataset.id==='mall'?point.x*2+18:point.x)}</td><td>{format(dataset.id==='mall'?point.y*500:point.y)}</td><td>{coords(point)}</td>
            </tr>)}</tbody>
          </table>
        </details>
      </section>
      <aside className="km-card km-play-controls" aria-labelledby="km-controls-title">
        <h3 id="km-controls-title">ตั้งค่าการทดลอง</h3>
        <div className="km-controls">
          <button type="button" className="button secondary" onClick={()=>loadDataset(dataset)}>เริ่มชุดนี้ใหม่</button>
          <label>จำนวนกลุ่ม K<select value={seeds.length} onChange={event => {
            setSeeds(startingCenters(points, dataset.seedIndices, Number(event.target.value)));
            restartPractice();
          }}>
            {points.slice(1, maxPracticeK).map((_, index) => <option key={index + 2} value={index + 2}>{index + 2}</option>)}
          </select></label>
        </div>
        <div className="km-seeds">{seeds.map((seed, i) => {
          const match = points.findIndex(point => point.x === seed.x && point.y === seed.y);
          return <label key={i}>จุดเริ่มต้น C{i + 1}<select value={match} onChange={event => moveCenter(i, points[Number(event.target.value)])}>
            <option value={-1} disabled>{coords(seed)} · พิกัดที่ลาก</option>
            {points.map((point, j) => <option key={point.id} value={j}>{point.id} {coords(point)}</option>)}
          </select></label>;
        })}</div>
        <PointEditor dataset={dataset} key={editorVersion} points={points} onSave={(index, position) => {
          setPointNotice('');
          savePoint(index, position);
        }} onPick={startPickingPoint} onCancelPick={() => setPointEdit(undefined)}/>
      </aside>
      <KMeansPractice dataset={dataset} key={practiceVersion} points={points} rounds={rounds} graphRef={graphCard} pointNotice={pointNotice}
        pointEdit={pointEdit && {
          label: pointEdit.index === points.length ? 'เลือกตำแหน่งของจุดใหม่' : `เลือกตำแหน่งใหม่ของจุด ${points[pointEdit.index].id}`,
          position: pointEdit.position,
          onPick: ({ x, y }) => {
            const count = (value: number) => Math.min(customerCountLimit, Math.max(0, Math.round(value)));
            setPointEdit(previous => previous && { ...previous, position: { x: count(x), y: count(y) } });
          },
          onSave: savePickedPoint,
          onCancel: () => setPointEdit(undefined),
        }}/>
      <p className="km-small">เมื่อระยะทางเท่ากัน ระบบเลือกกลุ่มเลขน้อยที่สุด กลุ่มว่างใช้ตำแหน่ง Centroid เดิม ตัวเลขที่แสดงปัดเศษเพื่อให้อ่านง่าย</p>
    </>}
  </section>;
}
