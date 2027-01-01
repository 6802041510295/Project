import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { DataTable, TrainingTable, TreeDiagram } from './Visuals';
import type { DiagramNode } from './Visuals';
import { choices, classLabel, decimal, distribution, features, featureLabels, featureValues, purchases, rankedSplits, split } from './math';
import type { Feature, TrainingRow } from './math';

type Selection = Feature | boolean;
type Action = { path: string; value: Selection };
type Group = { path: string; rows: readonly TrainingRow[]; remaining: readonly Feature[]; fallback: boolean; condition?: string };

function buildState(actions: readonly Action[], rows: readonly TrainingRow[]) {
  const groups = new Map<string, Group>();
  const pending: string[] = [];
  function grow(group: Group): DiagramNode {
    const { path, rows, remaining } = group;
    groups.set(path, group);
    const selection = actions.find(action => action.path === path)?.value;
    if (selection === undefined) {
      pending.push(path);
      return { kind: 'pending', label: path ? `${rows.length} ราย · เลือก` : 'เริ่มที่ราก' };
    }
    if (typeof selection === 'boolean') return { kind: 'leaf', label: classLabel(selection), outcome: selection };
    const available = remaining.filter(feature => feature !== selection);
    const counts = distribution(rows);
    return { kind: 'split', label: featureLabels[selection], branches: choices.map(value => ({
      label: featureValues[selection][value], node: grow({ path: path + value, rows: rows.filter(row => row[selection] === value),
        remaining: available, fallback: counts.yes > counts.no, condition: `${featureLabels[selection]} = ${featureValues[selection][value]}` }),
    })) };
  }
  const tree = grow({ path: '', rows, remaining: features, fallback: false });
  return { tree, groups, pending };
}

export function TreeBuilder({ challenge = false, rows = purchases, onFinished, onReset }: {
  challenge?: boolean; rows?: readonly TrainingRow[]; onFinished?: () => void; onReset?: () => void;
}) {
  const [actions, setActions] = useState<Action[]>([]);
  const [focus, setFocus] = useState('');
  const [tip, setTip] = useState('');
  const [showScores, setShowScores] = useState(false);
  const { tree, groups, pending } = buildState(actions, rows);
  const group = groups.get(focus)!;
  const { yes, no, entropy } = distribution(group.rows);
  const finished = !pending.length;
  const isPending = pending.includes(focus);
  const mustSplit = Boolean(yes && no && group.remaining.length);
  const expected = mustSplit ? rankedSplits(group.rows, group.remaining)[0].feature : group.rows.length ? yes > no : group.fallback;

  function choose(value: Selection) {
    if (value !== expected) {
      setTip(mustSplit ? 'ลองอีกที เลือกตัวที่มี Gain สูงสุดในกลุ่มนี้' : 'ลองนับดูอีกทีว่าในกลุ่มนี้คนซื้อหรือไม่ซื้อมีมากกว่า');
      return;
    }
    const next = [...actions, { path: focus, value }];
    const nextFocus = buildState(next, rows).pending[0];
    setActions(next); setShowScores(false);
    setTip(nextFocus === undefined ? 'สร้างครบแล้ว ทุกกิ่งจบที่โหนดใบ' : typeof value === 'boolean' ? `ได้โหนดใบ ${classLabel(value)} แล้ว` : `แตกกิ่งตาม${featureLabels[value]}แล้ว`);
    if (nextFocus !== undefined) setFocus(nextFocus);
    else onFinished?.();
  }

  return <>
    <div className="dt-workbench">
      <TreeDiagram node={tree} caption="ต้นไม้ที่คุณกำลังสร้าง" focusPath={focus} onNode={path => { setFocus(path); setTip(''); setShowScores(false); }}/>
      <aside className="dt-side">
        <h3>{group.condition ?? 'ชุดข้อมูลที่โหนดราก'}</h3>
        <div className="dt-facts"><span>ซื้อ {yes}</span><span>ไม่ซื้อ {no}</span><span>Entropy {decimal(entropy)}</span></div>
        {isPending ? <>
          <p>{mustSplit ? 'กลุ่มนี้มีทั้งคนซื้อและไม่ซื้อ กดตัวเลือกที่มี Gain สูงสุดเพื่อแตกกิ่ง' : !group.rows.length ? `กิ่งนี้ไม่มีข้อมูล ใช้คำตอบจากกลุ่มก่อนแบ่ง (${classLabel(group.fallback)})` : yes && no ? (yes === no ? 'จำนวนเท่ากัน ใช้ “ไม่ซื้อ” เป็นคำตอบในแบบฝึกนี้' : 'ไม่มีคำถามเหลือแล้ว กดคำตอบที่มีคนเลือกมากกว่า') : 'ทุกคนในกลุ่มตอบเหมือนกัน กดคำตอบนั้นเพื่อจบกิ่ง'}</p>
          <div className="dt-controls" role="group" aria-label={mustSplit ? 'เลือกเงื่อนไขแบ่งโหนด' : 'เลือกคลาสที่โหนดใบ'}>
            {mustSplit ? group.remaining.map(feature => <button type="button" className="button secondary" key={feature} onClick={() => choose(feature)}>
              {featureLabels[feature]}{(!challenge || showScores) && <small>{decimal(split(group.rows, feature).gain)}</small>}</button>) :
              [true, false].map(buys => <button type="button" className="button secondary" key={String(buys)} onClick={() => choose(buys)}>{classLabel(buys)}</button>)}
          </div>
          {challenge && mustSplit && !showScores && <button className="dt-hint" type="button" onClick={() => setShowScores(true)}>ใบ้ค่า Gain ของโหนดนี้</button>}
        </> : !finished && <button type="button" className="button secondary" onClick={() => { setFocus(pending[0]); setTip(''); }}>ไปยังโหนดที่ต้องสร้างต่อ</button>}
        {tip && <p className="dt-note" role="status">{tip}</p>}
        <div className="dt-controls">
          <button type="button" className="button secondary" disabled={!actions.length} onClick={() => {
            setFocus(actions.at(-1)!.path); setActions(actions.slice(0, -1)); setTip(''); setShowScores(false); onReset?.();
          }}><ChevronLeft size={17}/> ยกเลิกขั้นล่าสุด</button>
          <button type="button" className="dt-icon-button" aria-label="เริ่มสร้างต้นไม้ใหม่" disabled={!actions.length} onClick={() => {
            setActions([]); setFocus(''); setTip(''); setShowScores(false); onReset?.();
          }}><RotateCcw size={17}/></button>
        </div>
      </aside>
      {finished && <div className="dt-total"><Check size={20}/> ต้นไม้พร้อมทำนายแล้ว · {actions.filter(action => typeof action.value === 'boolean').length} โหนดใบ</div>}
    </div>
    <TrainingTable rows={group.rows} caption={group.condition ? `ข้อมูลในกิ่ง ${group.condition}` : 'ข้อมูลที่โหนดราก'}/>
  </>;
}

const demoStages: readonly { title: string; text: string; actions: Action[] }[] = [
  { title: 'เตรียมข้อมูล', text: 'ดูราคา โปรโมชัน และความจำเป็น เพื่อทำนายว่าลูกค้าจะซื้อไหม', actions: [] },
  { title: 'เลือกโหนดราก', text: 'ราคาได้ Gain สูงสุด จึงเป็นคำถามแรกและแยกเป็นถูกกับแพง', actions: [{ path: '', value: 'price' }] },
  { title: 'ปิดกิ่งที่ตอบเหมือนกัน', text: 'กลุ่มราคาถูกซื้อทุกคน จึงจบที่ใบ “ซื้อ” ส่วนราคาแพงยังตอบปนกัน', actions: [{ path: '0', value: true }] },
  { title: 'แบ่งเฉพาะกิ่งที่ยังปน', text: 'แยกกลุ่มราคาแพงตามโปรโมชัน กลุ่มไม่มีโปรโมชันจบที่ “ไม่ซื้อ”', actions: [{ path: '1', value: 'promotion' }, { path: '10', value: false }] },
  { title: 'จบครบทุกกิ่ง', text: 'กลุ่มแพงและมีโปรโมชันยังปนกัน ใช้ความจำเป็นแบ่งต่อ แล้วจบเป็นซื้อหรือไม่ซื้อ', actions: [{ path: '11', value: 'need' }, { path: '110', value: false }, { path: '111', value: true }] },
] as const;

export function TreeBuildDemo() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = demoStages.length - 1;
  const current = demoStages[stage];
  const { tree } = buildState(demoStages.slice(0, stage + 1).flatMap(item => item.actions), purchases);
  useEffect(() => {
    if (!playing || stage === last) return;
    const timer = window.setTimeout(() => {
      setStage(stage + 1);
      if (stage + 1 === last) setPlaying(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [playing, stage, last]);

  function go(index: number) { setPlaying(false); setStage(index); }

  return <>
    <div className="dt-stepper" role="group" aria-label="ขั้นตอนสาธิต">
      {demoStages.map((item, index) => <button type="button" key={item.title} aria-current={index === stage ? 'step' : undefined}
        onClick={() => go(index)}>{index + 1}. {item.title}</button>)}
    </div>
    <div className="dt-box"><p role="status"><strong>ขั้น {stage + 1} จาก {demoStages.length} · {current.title}</strong></p>
      <p>{current.text}</p>
      {stage < last && <p className="dt-note">{playing ? 'สาธิตกำลังเล่นอัตโนมัติ ขั้นต่อไปคือ ' : 'ดูขั้นนี้เสร็จแล้ว กด '}<strong>{demoStages[stage + 1].title}</strong></p>}
      <div className="dt-controls">
        <button type="button" className="button secondary" onClick={() => go(stage - 1)} disabled={stage === 0}><ChevronLeft size={16}/> ย้อนขั้น</button>
        <button type="button" className="button secondary" onClick={() => { if (stage === last) setStage(0); setPlaying(!playing); }}>
          {playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'หยุดชั่วคราว' : stage === last ? 'เล่นสาธิตใหม่' : 'เล่นสาธิตอัตโนมัติ'}</button>
        {stage < last && <button type="button" className="button primary" onClick={() => go(stage + 1)}>{demoStages[stage + 1].title} <ChevronRight size={16}/></button>}
      </div>
    </div>
    <div className="dt-build-frame dt-reading" key={stage}>
      {stage === 0 ? <TrainingTable/> : <TreeDiagram node={tree} caption="ต้นไม้ในขั้นนี้" highlight={stage === 1 ? 'root' : undefined}/>}
      {stage === 1 && <DataTable caption="เทียบค่า Information Gain เพื่อเลือกโหนดราก" headers={['ตัวเลือก', 'Weighted Entropy', 'Information Gain']}
        rows={rankedSplits(purchases).map(item => [featureLabels[item.feature], decimal(item.weighted), decimal(item.gain)])}/>}
    </div>
  </>;
}
