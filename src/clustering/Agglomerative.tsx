import { PairSteps } from './PairSteps';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { agglomerativePath } from '../model';
import { Dendrogram } from './Dendrogram';
import { clusterDistance, clusterName, distance, mergeClusters, points, rounded } from './agglomerativeMath';
import type { Linkage } from './agglomerativeMath';

export const methods = {
  single: ['Single', 'ระยะที่น้อยที่สุดของคู่สมาชิกข้ามกลุ่ม'],
  complete: ['Complete', 'ระยะที่มากที่สุดของคู่สมาชิกข้ามกลุ่ม'],
  average: ['Average', 'ค่าเฉลี่ยระยะของทุกคู่สมาชิกข้ามกลุ่ม'],
  ward: ['Ward', 'เลือกคู่ที่ทำให้ผลรวมกำลังสองภายในกลุ่ม (WCSS) เพิ่มน้อยที่สุด'],
} as const;
const colors = ['#6940c7', '#13705d', '#ad491b', '#2862ae'];

export function AgglomerativeExperiment({ view }: { view: 'distance' | 'lab' | 'dendrogram' | 'cut' }) {
  const [method, setMethod] = useState<Linkage>('single');
  const [round, setRound] = useState(view === 'cut' ? points.length - 1 : 0);
  const [pair, setPair] = useState<[number, number]>([0, 1]);
  const [cut, setCut] = useState<number | undefined>(view === 'cut' ? 4 : undefined);
  const { stages, merges } = mergeClusters(method);
  const groups = stages[round];
  const next = merges[round];
  const completed = merges[round - 1];
  const cutRound = cut == null ? round : merges.filter(merge => merge.height <= cut).length;
  const visibleGroups = stages[cutRound];
  const max = Math.ceil(merges.at(-1)!.height + 1);
  const [a, b] = pair.map(i => points[i]);

  function reset() { setRound(0); setCut(undefined); }
  function goTo(step: number) { setCut(undefined); setRound(step); }
  if (view === 'distance') return <section className="agg-panel" aria-labelledby="agg-distance">
      <h3 id="agg-distance">ลองวัดระยะระหว่างลูกค้าสองราย</h3>
      <p>X = จำนวนครั้งที่ซื้อสินค้าต่อเดือน · Y = จำนวนสินค้าเฉลี่ยต่อครั้ง</p>
      <div className="agg-toolbar">
        {pair.map((selected, index) => <label key={index}>ลูกค้าคนที่ {index + 1}
          <select value={selected} onChange={event => setPair(index === 0 ? [Number(event.target.value), pair[1]] : [pair[0], Number(event.target.value)])}>
            {points.map((point, i) => <option key={point.id} value={i}>{point.id} ({point.x}, {point.y})</option>)}
          </select>
        </label>)}
      </div>
      <p className="agg-equation" aria-live="polite">d({a.id}, {b.id}) = √[({a.x} − {b.x})² + ({a.y} − {b.y})²] = <strong>{rounded(distance(...pair))}</strong></p>
      <div className="assessment-table agg-matrix"><table>
        <caption>ตารางระยะทางลูกค้า A–D</caption>
        <thead><tr><th scope="col">ลูกค้า</th>{points.map(p => <th key={p.id} scope="col">{p.id}</th>)}</tr></thead>
        <tbody>{points.map((p, i) => <tr key={p.id}><th scope="row">{p.id}</th>{points.map((q, j) => <td key={q.id}>{(i === pair[0] && j === pair[1]) || (j === pair[0] && i === pair[1]) ? <mark>{distance(i, j)}</mark> : distance(i, j)}</td>)}</tr>)}</tbody>
      </table></div>
    </section>;
  if (view === 'dendrogram') return <section className="agg-panel">
    <Dendrogram labels={points.map(point => point.id)} merges={merges.slice(0, round)} max={6} showTicks/>
    <div className="agg-toolbar" role="group" aria-label="เลือกรอบการสร้างเดนโดรแกรม">
      {stages.map((_, index) => <button key={index} type="button" className={`button ${round === index ? 'primary' : 'secondary'}`} aria-pressed={round === index} onClick={() => goTo(index)}>{index === 0 ? 'เริ่มจากจุดข้อมูล' : `รอบ ${index}`}</button>)}
    </div>
    <p aria-live="polite">{completed ? `รอบ ${round} เชื่อม ${clusterName(completed.left)} กับ ${clusterName(completed.right)} ที่ระดับ ${rounded(completed.height)}` : 'วางข้อมูล A–D ที่ฐานของแผนภาพ'}</p>
  </section>;
  return <section className="agg-panel" aria-labelledby="agg-merge">
      <h3 id="agg-merge">{view === 'cut' ? 'ทดลองเลื่อนเส้นตัด' : 'ดูสาธิตทีละขั้น แล้วลองทำเอง'}</h3>
      <div className="agg-toolbar" role="group" aria-label="เกณฑ์วัดระยะระหว่างกลุ่ม">
        {(Object.keys(methods) as Linkage[]).map(id => <button className={`button ${method === id ? 'primary' : 'secondary'}`} type="button" key={id} aria-pressed={method === id} onClick={() => { setMethod(id); if (view === 'cut') setCut(mergeClusters(id).merges[1].height); else reset(); }}>{methods[id][0]}</button>)}
      </div>
      <p>{methods[method][1]}</p>
      {view==='lab' && <div className="mp-guide" aria-live="polite">
        <strong>ขั้นที่ {round+1} จาก 4 · {['เริ่มจาก 4 กลุ่ม','เหลือ 3 กลุ่ม','เหลือ 2 กลุ่ม','รวมเป็นกลุ่มเดียว'][round]}</strong>
        <div style={{display:'flex',gap:6,margin:'10px 0'}} aria-hidden="true">{stages.map((_,i)=><span key={i} style={{background:i<=round?'#087862':'#cce6dd',height:6,borderRadius:5,flex:1}}/>)}</div>
        {completed ? <span>รวม {clusterName(completed.left)} กับ {clusterName(completed.right)} ที่ระดับ {rounded(completed.height)}</span> : 'A, B, C และ D เริ่มคนละกลุ่ม ดูคู่ที่มีค่าต่ำสุดในตาราง'}
      </div>}
      {view==='lab' && <div className="agg-toolbar agg-round-actions" role="group" aria-label="เปลี่ยนขั้นการสาธิต">
        <button className="button secondary" type="button" disabled={!round} onClick={()=>goTo(round-1)}>ย้อนกลับ</button>
        {next ? <button className="button primary" type="button" onClick={()=>goTo(round+1)}>ขั้นถัดไป · รวม {clusterName(next.left)} กับ {clusterName(next.right)}</button> :
          <Link className="button primary" to={agglomerativePath('practice')} state={{ method }}>เริ่มฝึกเอง</Link>}
        {round>0 && <button className="button secondary" type="button" onClick={reset}>ดูใหม่</button>}
      </div>}
      <div className="agg-grid">
        <div className="agg-box">
          <h4>กลุ่มลูกค้าบนแกน X</h4>
          <p>ลูกค้าทุกรายมี Y = 2</p>
          <svg viewBox="0 0 340 125" role="img" aria-label={`กลุ่มลูกค้า ${visibleGroups.map(clusterName).join(' / ')}`}>
            <path d="M24 77H320" stroke="#b6a9ce"/>
            {points.map((point, i) => {
              const x = 25 + point.x * 23;
              const group = visibleGroups.findIndex(items => items.includes(i));
              return <g key={point.id}><circle cx={x} cy={58} r={16} fill={colors[group]}/><text x={x} y={63} textAnchor="middle" fill="white">{point.id}</text><text x={x} y={99} textAnchor="middle">{point.x}</text></g>;
            })}
          </svg>
          <div className="agg-groups" aria-live="polite">
            <strong>{cut == null ? `รอบ ${round} · ${groups.length} กลุ่ม` : `K = ${visibleGroups.length} ที่เส้นตัด ${rounded(cut)}`}</strong>
            {visibleGroups.map((group, i) => <span key={clusterName(group)} style={{ borderColor: colors[i] }}>{clusterName(group).split('').join(', ')}</span>)}
          </div>
        </div>
        <div className="agg-box">
          <h4>เดนโดรแกรม</h4>
          <Dendrogram labels={points.map(point => point.id)} merges={merges.slice(0, round)} max={max} cut={cut} metric={method === 'ward' ? 'WCSS ที่เพิ่มขึ้น' : 'ระยะทาง'}/>
        </div>
      </div>
      {round === merges.length && <label className="agg-cut">
        <strong>ลากเส้นตัดเพื่อดูจำนวนกลุ่ม</strong>
        <input type="range" min={0} max={max} step="0.01" value={cut ?? max} onChange={event => setCut(Number(event.target.value))}/>
        <span>เส้นตัดที่ระดับ {rounded(cut ?? max)} · K = {visibleGroups.length}</span>
      </label>}
      {view === 'lab' && next && <><div className="assessment-table agg-matrix"><table>
        <caption>{method === 'ward' ? 'ตาราง WCSS ที่เพิ่มขึ้นหากรวมกลุ่ม' : 'ตารางระยะทางของกลุ่มในรอบปัจจุบัน'}</caption>
        <thead><tr><th scope="col">กลุ่ม</th>{groups.map(group => <th scope="col" key={clusterName(group)}>{clusterName(group)}</th>)}</tr></thead>
        <tbody>{groups.map(a => <tr key={clusterName(a)}>
          <th scope="row">{clusterName(a)}</th>
          {groups.map(b => <td key={clusterName(b)}>{a === b ? '—' : next && ((a === next.left && b === next.right) || (b === next.left && a === next.right))
            ? <mark>{rounded(next.height)}</mark> : rounded(clusterDistance(a, b, method))}</td>)}
        </tr>)}</tbody>
      </table></div>
      <div className="mp-guide">
        <strong>รอบที่ {round+1} · ทำไมจึงรวม {clusterName(next.left)} กับ {clusterName(next.right)}</strong>
        <p>1. อ่านตารางเพียงครึ่งเดียว เพราะคู่กลับด้านมีค่าเท่ากัน ข้ามช่องขีดที่เป็นกลุ่มเดียวกัน</p>
        <p>2. เปรียบเทียบ {groups.length*(groups.length-1)/2} คู่ ค่าที่ไฮไลต์ {rounded(next.height)} ต่ำที่สุด</p>
        <details key={round+method}><summary>ดูที่มาของค่า {rounded(next.height)} ทีละขั้น</summary><PairSteps a={next.left} b={next.right} method={method}/></details>

      </div></>}
    </section>;
}
