import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Home, Pause, Play, RotateCcw, ShoppingBag } from 'lucide-react';
import { diagramAt, purchaseDiagram, purchasePath, TrainingTable, TreeDiagram } from './Visuals';
import type { DiagramNode } from './Visuals';
import { featureLabels, features, featureValues, purchaseTree } from './math';
import type { Inputs } from './math';

const housingTree: DiagramNode = {
  kind: 'split', label: 'พื้นที่บ้าน', branches: [
    { label: '≤ 100 ตร.ม.', node: { kind: 'leaf', label: '2.4 ล้านบาท', outcome: true } },
    { label: '> 100 ตร.ม.', node: { kind: 'leaf', label: '4.1 ล้านบาท', outcome: true } },
  ],
};

type WalkProps = {
  tree: DiagramNode; expected: string; caseLabel: string; facts: readonly string[]; caption: string;
  mode?: 'guided' | 'free' | 'challenge'; onReached?: () => void;
};

export function RuleLine({ tree, path }: { tree: DiagramNode; path: string }) {
  const conditions = Array.from(path, (choice, i) => {
    const node = diagramAt(tree, path.slice(0, i));
    return node.kind === 'split' ? `${node.label} = ${node.branches[Number(choice)].label}` : '';
  });
  const node = diagramAt(tree, path);
  return <div className="dt-rule" aria-label="กฎ IF–THEN">
    {conditions.map((condition, i) => <span className="dt-rule-part" key={i}><b>{i ? 'AND' : 'IF'}</b>{condition}</span>)}
    {node.kind === 'leaf' && <span className="dt-rule-part" data-outcome={node.outcome}><b>THEN</b>{node.label}</span>}
    {!conditions.length && node.kind === 'split' && <span>เส้นทางที่เลือกจะกลายเป็นกฎ</span>}
  </div>;
}

export function Walk({ tree, expected, caseLabel, facts, caption, mode = 'guided', onReached }: WalkProps) {
  const [path, setPath] = useState('');
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const current = diagramAt(tree, path);
  const reached = current.kind === 'leaf';
  const options = current.kind === 'split' ? current.branches : [];

  function reset() { setPath(''); setPlaying(false); setMessage(''); }
  function step(index: number) {
    setPlaying(false);
    if (mode !== 'free' && String(index) !== expected[path.length]) {
      setMessage(`ดู “${current.label}” บนการ์ดลูกค้า แล้วกดกิ่งที่ตรงกัน`);
      return;
    }
    setMessage('');
    const next = path + index;
    setPath(next);
    if (diagramAt(tree, next).kind === 'leaf') onReached?.();
  }

  useEffect(() => {
    if (!playing || path.length >= expected.length) return;
    const timer = window.setTimeout(() => {
      const next = expected.slice(0, path.length + 1);
      setPath(next);
      if (next === expected) setPlaying(false);
    }, 660);
    return () => window.clearTimeout(timer);
  }, [expected, path, playing]);

  return <div className="dt-workbench">
    <TreeDiagram node={tree} caption={caption} activePath={path} focusPath={path} onBranch={step}/>
    <aside className="dt-side">
      <h3>{caseLabel}</h3>
      {facts.length > 0 && <div className="dt-facts">{facts.map(fact => <span key={fact}>{fact}</span>)}</div>}
      <div className="dt-step-result" role="status" data-outcome={current.kind === 'leaf' ? current.outcome : undefined}>
        <small>{reached ? 'ผลการทำนาย' : 'เงื่อนไขที่ต้องตรวจ'}</small>
        <strong>{current.label}</strong>
        {message && <span className="dt-retry">{message}</span>}
      </div>
      {!reached && <div className="dt-controls" aria-label="เลือกกิ่งจากเงื่อนไขปัจจุบัน">
        {options.map((branch, i) => <button key={branch.label} type="button" className="button secondary" onClick={() => step(i)}>
          {branch.label}<ArrowRight size={15}/></button>)}
      </div>}
      <div className="dt-controls">
        {reached && !path.length && mode === 'challenge' && <button type="button" className="button primary" onClick={onReached}>ยืนยันคำทำนาย</button>}
        {mode === 'guided' && <button type="button" className="button primary" onClick={() => {
          if (!expected.startsWith(path) || reached) setPath('');
          setMessage(''); setPlaying(!playing);
        }}>{playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'หยุดชั่วคราว' : 'เล่นเส้นทาง'}</button>}
        <button type="button" className="button secondary" onClick={() => { setPlaying(false); setPath(path.slice(0, -1)); setMessage(''); }}
          disabled={!path.length}><ChevronLeft size={17}/> ย้อนกิ่ง</button>
        <button type="button" className="dt-icon-button" aria-label="เริ่มจากรากใหม่" onClick={reset}><RotateCcw size={17}/></button>
      </div>
    </aside>
    <RuleLine tree={tree} path={path}/>
  </div>;
}

export const sample: Inputs = { price: 1, promotion: 1, need: 1 };
export const purchaseVisual = purchaseDiagram(purchaseTree);
export const factsFor = (input: Inputs) => features.map(feature => `${featureLabels[feature]} ${featureValues[feature][input[feature]]}`);

const exampleCases: readonly { title: string; input: Inputs }[] = [
  { title: 'แล็ปท็อปสำหรับเรียน', input: sample },
  { title: 'สมุดจดราคาเบา', input: { price: 0, promotion: 0, need: 0 } },
  { title: 'จอเสริมไม่มีโปรโมชัน', input: { price: 1, promotion: 0, need: 1 } },
  { title: 'หูฟังลดราคาที่มีใช้อยู่แล้ว', input: { price: 1, promotion: 1, need: 0 } },
];

export function ExampleGallery() {
  const [type, setType] = useState<'classification' | 'regression'>('classification');
  const [example, setExample] = useState(0);
  const [housing, setHousing] = useState(85);
  const [column, setColumn] = useState<'features' | 'target'>('features');
  const selected = exampleCases[example];
  return <>
    <div className="dt-toolbar">
      <div className="dt-controls" role="group" aria-label="ประเภทของ Decision Tree">
        <button type="button" className="button secondary" aria-pressed={type === 'classification'} onClick={() => setType('classification')}>
          <ShoppingBag size={17}/> จำแนกประเภท</button>
        <button type="button" className="button secondary" aria-pressed={type === 'regression'} onClick={() => setType('regression')}>
          <Home size={17}/> ทำนายตัวเลข</button>
      </div>
      {type === 'classification' && <div className="dt-controls" role="group" aria-label="เปลี่ยนตัวอย่างลูกค้า">
        <button type="button" className="dt-icon-button" aria-label="ตัวอย่างก่อนหน้า" onClick={() => setExample((example + exampleCases.length - 1) % exampleCases.length)}><ChevronLeft size={20}/></button>
        <strong>{example + 1} / {exampleCases.length}</strong>
        <button type="button" className="dt-icon-button" aria-label="ตัวอย่างถัดไป" onClick={() => setExample((example + 1) % exampleCases.length)}><ChevronRight size={20}/></button>
      </div>}
    </div>
    {type === 'classification' ? <Walk key={'buy' + example} tree={purchaseVisual} expected={purchasePath(purchaseTree, selected.input)}
      caption="ต้นไม้ตัดสินใจซื้อสินค้า" caseLabel={selected.title} facts={factsFor(selected.input)}/> : <>
      <label className="dt-box">พื้นที่บ้าน <strong>{housing} ตร.ม.</strong>
        <input type="range" min={45} max={160} value={housing} onChange={event => setHousing(Number(event.target.value))}/></label>
      <Walk key={'house' + Number(housing > 100)} tree={housingTree} expected={housing > 100 ? '1' : '0'}
        caption="ต้นไม้ทำนายราคาบ้านจากข้อมูลสมมติ" caseLabel="บ้านตัวอย่าง" facts={[`พื้นที่ ${housing} ตร.ม.`]}/>
    </>}
    <details className="dt-details">
      <summary>ดูชุดข้อมูลที่ใช้สอนต้นไม้</summary>
      <div className="dt-controls" role="group" aria-label="ส่วนประกอบชุดข้อมูล">
        <button type="button" className="button secondary" aria-pressed={column === 'features'} onClick={() => setColumn('features')}>Features</button>
        <button type="button" className="button secondary" aria-pressed={column === 'target'} onClick={() => setColumn('target')}>Target</button>
      </div>
      <p><Check size={15}/> {column === 'features' ? 'ราคา โปรโมชัน และความจำเป็น คือข้อมูลที่ต้นไม้ใช้ตั้งคำถาม' : 'คำตอบซื้อหรือไม่ซื้อที่กำกับข้อมูลฝึกฝน คือ Target ของการเรียนรู้แบบมีผู้สอน (Supervised Learning)'}</p>
      <div className="dt-training-highlight" data-column={column}><TrainingTable/></div>
    </details>
  </>;
}
