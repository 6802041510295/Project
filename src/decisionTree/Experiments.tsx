import { useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { TrainingTable, purchaseDiagram, purchasePath, TreeDiagram } from './Visuals';
import { factsFor, purchaseVisual, RuleLine, sample, Walk } from './Walkthrough';
import { buildTree, choices, decimal, distribution, features, featureLabels, featureValues, purchases, split } from './math';
import type { Feature, Inputs, TrainingRow } from './math';

const rulePaths = ['0', '10', '111', '110'];

export function RuleExplorer() {
  const [selected, setSelected] = useState<string | null>(null);
  return <>
    <Walk tree={purchaseVisual} expected="111" caseLabel="ตัวอย่างข้อมูลใหม่จากใบเนื้อหา" facts={factsFor(sample)} caption="เดินตามกิ่งเพื่อเขียนกฎ"/>
    <details className="dt-details" open>
      <summary>สำรวจทั้ง 4 กฎจากต้นไม้</summary>
      <div className="dt-workbench">
        <TreeDiagram node={purchaseVisual} caption="เส้นทางของกฎที่เลือก" activePath={selected ?? undefined} focusPath={selected ?? undefined}
          leavesOnly onNode={setSelected}/>
        <div className="dt-side">
          <p>กดปุ่มกฎหรือกดโหนดใบในต้นไม้</p>
          <div className="dt-controls" role="group" aria-label="กฎจากต้นไม้">
            {rulePaths.map((path, index) => <button type="button" key={path} className="button secondary" aria-pressed={path === selected}
              onClick={() => setSelected(path)}>กฎ {index + 1}<ChevronRight size={16}/></button>)}
          </div>
        </div>
        {selected !== null && <RuleLine path={selected} tree={purchaseVisual}/>}
      </div>
    </details>
  </>;
}

export function Lab() {
  const [rows, setRows] = useState(purchases);
  const [root, setRoot] = useState<Feature | 'auto'>('auto');
  const [input, setInput] = useState<Inputs>(sample);
  const [revision, setRevision] = useState(0);
  const tree = buildTree(rows, features, root === 'auto' ? undefined : root);
  const result = tree.kind === 'split' ? split(rows, tree.feature) : null;
  const target = purchasePath(tree, input);
  const counts = distribution(rows);
  function changeRow(id: number, change: Partial<Omit<TrainingRow, 'id'>>) {
    setRows(current => current.map(row => row.id === id ? { ...row, ...change } : row));
    setRevision(current => current + 1);
  }

  return <>
    <div className="dt-box">
      <div className="dt-toolbar">
        <h3>เลือกโหนดราก</h3>
        <div className="dt-controls" role="group" aria-label="โหนดรากที่ต้องการทดลอง">
          {(['auto', ...features] as const).map(item => <button key={item} className="button secondary" type="button" aria-pressed={root === item}
            onClick={() => { setRoot(item); setRevision(revision + 1); }}>{item === 'auto' ? 'เลือกจาก Gain สูงสุด' : featureLabels[item]}</button>)}
        </div>
      </div>
      <div className="dt-facts" role="status">{result ? <>
        <span>ราก {featureLabels[result.feature]}</span><span>Weighted Entropy {decimal(result.weighted)}</span><span>Gain {decimal(result.gain)}</span>
      </> : <span>ทุกแถวเป็นคลาสเดียวกัน จบที่โหนดใบ</span>}</div>
    </div>
    <div className="dt-box dt-customer-controls">
      <h3>สร้างลูกค้ารายใหม่</h3>
      {features.map(feature => <div key={feature}><strong>{featureLabels[feature]}</strong>
        <div className="dt-controls" role="group" aria-label={featureLabels[feature]}>
          {choices.map(value => <button className="button secondary" data-value={value} type="button" key={value} aria-pressed={input[feature] === value}
            onClick={() => { setInput({ ...input, [feature]: value }); setRevision(revision + 1); }}>{featureValues[feature][value]}</button>)}
        </div>
      </div>)}
    </div>
    <Walk key={revision} tree={purchaseDiagram(tree)} expected={target} caseLabel="ข้อมูลลูกค้ารายใหม่" facts={factsFor(input)} caption="ต้นไม้จากข้อมูลในแล็บ"/>
    <details className="dt-details">
      <summary>แก้ข้อมูลฝึกฝนแล้วดูต้นไม้เปลี่ยน</summary>
      <p>ในแถว <strong>ลูกค้า 3</strong> เปลี่ยนช่อง “ซื้อสินค้า?” เป็น <strong>ไม่ซื้อ</strong> แล้วดูต้นไม้ด้านบน</p>
      <div className="dt-toolbar"><div className="dt-facts"><span>ซื้อ {counts.yes}</span><span>ไม่ซื้อ {counts.no}</span><span>Entropy {decimal(counts.entropy)}</span></div>
        <button type="button" className="button secondary" onClick={() => { setRows(purchases); setRevision(revision + 1); }}><RotateCcw size={16}/> คืนชุดข้อมูลเดิม</button></div>
      <TrainingTable rows={rows} onEdit={changeRow}/>
      {result && <div className="dt-split-groups">{result.groups.map(group => <div className="dt-box" key={group.value}>
        <TrainingTable rows={group.members} columns={[result.feature]} caption={`${featureLabels[result.feature]} ${featureValues[result.feature][group.value]} · ${group.members.length} คน`}/><span>Entropy {decimal(group.entropy)}</span>
      </div>)}</div>}
    </details>
  </>;
}
