import { useMemo, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { PointEditor, customerCountLimit } from './PointEditor';
import KMeansPractice from './Practice';
import WorkedExample from './WorkedExample';
import { coords, format, run } from './math';
import type { Point, Position } from './math';

type Dataset = {
  id: string;
  label: string;
  points: Point[];
  seedIndices: number[];
  defaultK: number;
};

const maxPracticeK = 6;

// Coordinates count snacks and bottles bought in one month.
function customers(coordinates: [number, number][]): Point[] {
  return coordinates.map(([x, y], index) => ({ id: String.fromCharCode(65 + index), x, y }));
}

const defaultDataset: Dataset = {
  id: 'four-points',
  label: 'ลูกค้า 4 คน A–D',
  points: customers([[2, 2], [3, 4], [7, 8], [8, 10]]),
  seedIndices: [0, 2, 1, 3],
  defaultK: 2,
};

const datasets: Dataset[] = [
  defaultDataset,
  {
    id: 'six-points',
    label: 'ลูกค้า 6 คน A–F',
    points: customers([[1, 3], [2, 4], [3, 11], [4, 13], [9, 8], [11, 9]]),
    seedIndices: [0, 2, 4, 5],
    defaultK: 3,
  },
  {
    id: 'nine-customers',
    label: 'ลูกค้า 9 คน A–I',
    points: customers([[1, 3], [2, 5], [3, 4], [6, 8], [7, 10], [8, 9], [11, 15], [12, 14], [13, 16]]),
    seedIndices: [0, 3, 6],
    defaultK: 3,
  },
  {
    id: 'twelve-points',
    label: 'ลูกค้า 12 คน A–L',
    points: customers([[1, 2], [2, 4], [3, 3], [3, 11], [4, 13], [5, 12], [8, 6], [9, 7], [10, 5], [11, 15], [12, 17], [13, 16]]),
    seedIndices: [0, 3, 6, 9],
    defaultK: 4,
  },
];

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
  const [mode, setMode] = useState<'guided' | 'practice'>('guided');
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
        <p>{mode === 'guided' ? 'ดูวิธีจัดกลุ่มข้อมูล A–I ตามลำดับ' : `ฝึกจัดกลุ่มลูกค้าร้านค้า · ${points.length} คน`}</p>
      </div>
    </header>
    <div className="km-mode" role="group" aria-label="โหมดการทดลอง">
      <button className="button secondary" type="button" aria-pressed={mode === 'guided'} onClick={() => {
        setPointEdit(undefined);
        setPointNotice('');
        setMode('guided');
      }}>เรียนรู้ทีละขั้น</button>
      <button className="button secondary" type="button" ref={practiceButton} aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>ลองคำนวณเอง</button>
    </div>
    <div hidden={mode !== 'guided'}>
      <WorkedExample active={mode === 'guided'} onPractice={() => {
        setMode('practice');
        practiceButton.current?.focus();
      }}/>
    </div>
    {mode === 'practice' && <>
      <section className="km-card km-customer-context" aria-labelledby="km-customer-title">
        <h3 id="km-customer-title">จัดกลุ่มลูกค้าร้านขนมและเครื่องดื่ม</h3>
        <p>ข้อมูลจำลองใน 1 เดือน ลองจัดลูกค้าที่ซื้อขนมและเครื่องดื่มในจำนวนใกล้เคียงกันให้อยู่กลุ่มเดียวกัน</p>
        <dl className="km-customer-axes">
          <div><dt>X</dt><dd><b>จำนวนขนม</b><span>ชิ้น</span></dd></div>
          <div><dt>Y</dt><dd><b>จำนวนเครื่องดื่ม</b><span>ขวด</span></dd></div>
        </dl>
      </section>
      <aside className="km-card km-play-controls" aria-labelledby="km-controls-title">
        <h3 id="km-controls-title">ตั้งค่าการทดลอง</h3>
        <div className="km-controls">
          <label>ชุดข้อมูล<select value={edited ? 'custom' : dataset.id} onChange={event => {
            const choice = datasets.find(item => item.id === event.target.value);
            if (choice) loadDataset(choice);
          }}>
            {datasets.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            {edited && <option value="custom">ชุดที่แก้ไขเอง</option>}
          </select></label>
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
        <details className="km-editor">
          <summary>ดูข้อมูลลูกค้าและพิกัดบนกราฟ</summary>
          <table className="km-customer-table">
            <thead><tr><th scope="col">ลูกค้า</th><th scope="col">ขนม (ชิ้น)</th><th scope="col">เครื่องดื่ม (ขวด)</th><th scope="col">พิกัด (X, Y)</th></tr></thead>
            <tbody>{points.map(point => <tr key={point.id}>
              <th scope="row">{point.id}</th><td>{format(point.x)}</td><td>{format(point.y)}</td><td>{coords(point)}</td>
            </tr>)}</tbody>
          </table>
        </details>
        <PointEditor key={editorVersion} points={points} onSave={(index, position) => {
          setPointNotice('');
          savePoint(index, position);
        }} onPick={startPickingPoint} onCancelPick={() => setPointEdit(undefined)}/>
      </aside>
      <KMeansPractice key={practiceVersion} points={points} rounds={rounds} graphRef={graphCard} pointNotice={pointNotice}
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
