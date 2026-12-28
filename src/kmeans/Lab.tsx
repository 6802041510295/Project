import { useMemo, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { PointEditor, customerCountLimit } from './PointEditor';
import KMeansPractice, { KMeansPracticeSetup } from './Practice';
import type { PointEdit } from './Practice';
import WorkedExample from './WorkedExample';
import { coords, format, run } from './math';
import type { Point, Position } from './math';

import { datasets, type Dataset } from './practiceData';
import { ShoppingBasket, Store, BookOpen, MapPin } from 'lucide-react';
const icons = [ShoppingBasket, Store, BookOpen, MapPin];
const defaultDataset = datasets[0];
const maxPracticeK = 6;

export function KMeansLab() {
  return <section id="chapter-lab" className="panel chapter-activity km-block km-lab" aria-labelledby="km-lab-title">
    <header className="km-lab-heading">
      <FlaskConical size={23} aria-hidden="true"/>
      <div>
        <h2 id="km-lab-title">Interactive K-Means Playground</h2>
        <p>ดูวิธีจัดกลุ่มข้อมูล A–I ตามลำดับ</p>
      </div>
    </header>
    <WorkedExample/>
  </section>;
}

export function KMeansPracticePage({ number, title }: { number: string; title: string }) {
  const graphCard = useRef<HTMLDivElement>(null);
  const [dataset, setDataset] = useState(defaultDataset);
  const [edited, setEdited] = useState(false);
  const [points, setPoints] = useState(defaultDataset.points);
  const [k, setK] = useState(defaultDataset.defaultK);
  const [seeds, setSeeds] = useState<Position[]>([]);
  const [seedNotice, setSeedNotice] = useState('');
  const [editorVersion, setEditorVersion] = useState(0);
  const [practiceVersion, setPracticeVersion] = useState(0);
  const [pointEdit, setPointEdit] = useState<{ index: number; position?: Position }>();
  const [pointNotice, setPointNotice] = useState('');
  const ready = seeds.length === k;
  const rounds = useMemo(() => ready ? run(points, seeds) : [], [points, ready, seeds]);

  function restartPractice() {
    setPracticeVersion(value => value + 1);
  }

  function loadDataset(next: Dataset) {
    setPoints(next.points);
    setDataset(next);
    setEdited(false);
    setPointEdit(undefined);
    setPointNotice('');
    setK(next.defaultK);
    clearCenters();
    setEditorVersion(value => value + 1);
  }

  function clearCenters() {
    setSeeds([]);
    setSeedNotice('');
    restartPractice();
  }

  function placeCenter({ x, y }: Position) {
    if (ready || pointEdit) return;
    const position = { x: Math.round(x) || 0, y: Math.round(y) || 0 };
    if (seeds.some(seed => seed.x === position.x && seed.y === position.y)) {
      setSeedNotice('ตำแหน่งนี้มี Centroid แล้ว กรุณาเลือกพิกัดอื่น');
      return;
    }
    setSeedNotice('');
    setSeeds(current => [...current, position]);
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
    clearCenters();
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

  const graphPointEdit: PointEdit | undefined = pointEdit && {
    label: pointEdit.index === points.length ? 'เลือกตำแหน่งของจุดใหม่' : `เลือกตำแหน่งใหม่ของจุด ${points[pointEdit.index].id}`,
    position: pointEdit.position,
    onPick: ({ x, y }) => {
      const count = (value: number) => Math.min(customerCountLimit, Math.max(0, Math.round(value)));
      setPointEdit(previous => previous && { ...previous, position: { x: count(x), y: count(y) } });
    },
    onSave: savePickedPoint,
    onCancel: () => setPointEdit(undefined),
  };

  return <section className="panel chapter-activity km-block km-lab" aria-labelledby="km-practice-page-title">
    <header className="km-lab-heading">
      <span className="topic-index">{number}</span>
      <div>
        <h2 id="km-practice-page-title">{title}</h2>
        <p>{dataset.label} · {points.length} จุด · K = {k}</p>
      </div>
    </header>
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
      <p className="km-small">เมื่อเปลี่ยนชุดข้อมูล ให้เลือกตำแหน่ง Centroid ใหม่ คำตอบและจุดที่แก้ไขไว้จะถูกล้าง</p>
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
        <label>จำนวนกลุ่ม K<select value={k} onChange={event => {
          setK(Number(event.target.value));
          setPointEdit(undefined);
          clearCenters();
        }}>
          {points.slice(1, maxPracticeK).map((_, index) => <option key={index + 2} value={index + 2}>{index + 2}</option>)}
        </select></label>
      </div>
      <PointEditor dataset={dataset} key={editorVersion} points={points} onSave={(index, position) => {
        setPointNotice('');
        savePoint(index, position);
      }} onPick={startPickingPoint} onCancelPick={() => setPointEdit(undefined)}/>
    </aside>
    {ready ? <KMeansPractice dataset={dataset} key={practiceVersion} points={points} rounds={rounds}
      graphRef={graphCard} pointNotice={pointNotice} pointEdit={graphPointEdit} onResetCenters={clearCenters}/>
      : <KMeansPracticeSetup dataset={dataset} points={points} k={k} seeds={seeds} seedNotice={seedNotice}
        graphRef={graphCard} pointNotice={pointNotice} pointEdit={graphPointEdit} onPickCenter={placeCenter}
        onUndoCenter={() => { setSeeds(current => current.slice(0, -1)); setSeedNotice(''); }}/> }
    <p className="km-small">เมื่อระยะทางเท่ากัน ระบบเลือกกลุ่มเลขน้อยที่สุด กลุ่มว่างใช้ตำแหน่ง Centroid เดิม ตัวเลขที่แสดงปัดเศษเพื่อให้อ่านง่าย</p>
  </section>;
}
