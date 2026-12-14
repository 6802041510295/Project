import { PairSteps } from './PairSteps';
import { useState } from 'react';
import { methods, AgglomerativeExperiment } from './Agglomerative';
import { Dendrogram } from './Dendrogram';
import { clusterDistance, clusterName as name, mergeClusters, points, rounded, type Linkage, type Cluster } from './agglomerativeMath';
import './practice.css';

const sets = [
  ['ลูกค้าในบทเรียน','ซื้อสินค้า (ครั้ง/เดือน)','สินค้าเฉลี่ย (ชิ้น/ครั้ง)',points.map(p=>[p.x,p.y])],
  ['ห้องสมุด · จำลอง','เข้าใช้ (ครั้ง/เดือน)','ยืมหนังสือ (เล่ม/เดือน)',[[1,1],[4,3],[9,5],[10,6]]],
  ['การเรียน · จำลอง','อ่านหนังสือ (ชม./สัปดาห์)','ฝึกโจทย์ (ชม./สัปดาห์)',[[1,2],[5,4],[6,6],[10,3]]],
  ['กีฬา · จำลอง','เดิน (กม./สัปดาห์)','วิ่ง (กม./สัปดาห์)',[[2,1],[3,3],[5,5],[11,7]]]
] as const;
const colors=['#683ac5','#087862','#be5020','#2562aa'];
const pair=(a:Cluster,b:Cluster)=>name(a)+' – '+name(b);
export function MergePractice(){
  const [demo,show]=useState(true);
  const [started,begin]=useState(false);
  function switchMode(toDemo:boolean){
    show(toDemo);
    requestAnimationFrame(()=>document.getElementById('agg-current-title')?.scrollIntoView({block:'center'}));
  }
  const [index,choose]=useState(0);
  const [method,setMethod]=useState<Linkage>('single');
  const [attempt,restart]=useState(0);
  return <div className="mp">
    {demo ? <>
      {started && <button className="button secondary" onClick={()=>switchMode(false)}>กลับไปฝึกต่อ</button>}
      <AgglomerativeExperiment view="lab" onPractice={selected=>{
        if(!started)setMethod(selected);
        begin(true);switchMode(false);
      }} resume={started}/>
    </> : <div className="agg-toolbar"><strong>ฝึกคำนวณเอง</strong><button className="button secondary" onClick={()=>switchMode(true)}>ย้อนดูสาธิต</button></div>}
    <div hidden={demo}>
      <div className="mp-controls">
        <label>ชุดข้อมูล<select value={index} onChange={e=>choose(+e.target.value)}>{sets.map(([title],i)=><option key={title} value={i}>{title}</option>)}</select></label>
        <label>เกณฑ์รวมกลุ่ม<select value={method} onChange={e=>setMethod(e.target.value as Linkage)}>{Object.entries(methods).map(([id,[title]])=><option value={id} key={id}>{title} Linkage</option>)}</select></label>
        <button className="button secondary" onClick={()=>restart(attempt+1)}>เริ่มใหม่</button>
      </div>
      <Exercise key={index+method+attempt} index={index} method={method}/>
    </div>

  </div>
}

function Exercise({index,method}:{index:number;method:Linkage}){
  const [,xLabel,yLabel,coords]=sets[index];
  const data=coords.map(([x,y],i)=>({x,y,id:points[i].id}));
  const {stages,merges}=mergeClusters(method,data);
  const [round,advance]=useState(0);
  const [values,write]=useState<Record<string,string>>({});
  const [checked,check]=useState(false);
  const [msg,tell]=useState('');
  const [hint,focus]=useState(0);
  const [cut,move]=useState(2);
  const [won,pass]=useState(false);
  const groups=stages[round], done=round===3, ward=method==='ward';
  const rows=groups.flatMap((a,i)=>groups.slice(i+1).map(b=>({a,b,id:pair(a,b),answer:rounded(clusterDistance(a,b,method,data))})));
  const valid=({id,answer}:typeof rows[number])=>!!values[id]?.trim() && Number(values[id])===Number(answer);
  const ready=checked && rows.every(valid);
  const current=rows[hint];
  const metric=ward?'WCSS ที่เพิ่มขึ้น':'ระยะทาง';
  function merge(id:string){
    const {left,right,height}=merges[round];
    if(id!==pair(left,right))return tell('ลองอีกครั้ง เลือกคู่ที่มีค่าต่ำสุดจากทุกแถว');
    tell('รวม '+id+' ที่ระดับ '+rounded(height)+' แล้ว');
    advance(round+1);check(false);focus(0);
  }
  const level=Number(rounded((merges[cut-1].height+merges[cut].height)/2));
  const shown=done?stages[cut]:groups;
  const last=merges[round-1];
  return <>
    <div className="mp-rule"><strong>{methods[method][0]} Linkage</strong> · {methods[method][1]}</div>
    <div className="mp-guide" aria-live="polite">
      <strong>{done?'ขั้นที่ 5 · อ่านเส้นตัด':ready?'ขั้นที่ 3 · เลือกคู่ที่จะรวม':round?'ขั้นที่ 4 · ปรับตาราง แล้วคำนวณรอบใหม่':'ขั้นที่ 1 · เริ่มจาก 4 กลุ่ม'}</strong>
      <p>{done?'เริ่มจากชื่อที่ฐาน ไล่กิ่งขึ้นไปถึงเส้นประ จุดที่เชื่อมกันใต้เส้นอยู่กลุ่มเดียวกัน ให้นับกิ่งที่เส้นประตัดผ่าน':ready?'เปรียบเทียบค่าที่ตรวจแล้วทุกแถว กด “รวมคู่นี้” ที่แถวค่าน้อยที่สุด แม้ใช้ Complete ก็ยังเลือกค่าต่ำสุดระหว่างกลุ่ม':round?
      'รอบก่อนรวม '+pair(last.left,last.right)+' เพราะมีค่าต่ำสุด '+rounded(last.height)+' ตอนนี้เหลือ '+groups.map(name).join(' / ')+' คำนวณใหม่เฉพาะคู่ที่มีกลุ่มใหม่ ส่วนคู่อื่นใช้ค่าเดิม':
      'ให้ A, B, C และ D อยู่คนละกลุ่ม อ่านพิกัด (X, Y) จากกราฟ จับคู่โดยไม่นับคู่ซ้ำ จะได้ 3 + 2 + 1 = 6 คู่'}</p>
    </div>
    <div className="mp-grid">
      <section className="agg-box">
        <h3>{done?'อ่านเดนโดรแกรม':'ข้อมูลทั้ง 4 จุด'}</h3>
        {!done && <>
          <p>X · {xLabel}<br/>Y · {yLabel}</p>
          <svg viewBox="0 0 340 185" role="img" aria-label="กราฟพิกัดของข้อมูล A ถึง D">
            {[0,2,4,6,8].map(n=><g key={n}><path d={`M30 ${158-n*17}H314`} stroke="#e5e0ef"/><text x="9" y={162-n*17}>{n}</text></g>)}
            {[2,4,6,8,10,12].map(n=><text key={n} x={30+n*22} y="177" textAnchor="middle">{n}</text>)}
            <path d="M30 12V158H318" fill="none" stroke="#847599"/><text x="5" y="11">Y</text><text x="324" y="162">X</text>
            {data.map((p,i)=><g key={i} transform={`translate(${30+p.x*22} ${158-p.y*17})`}><circle r="11" fill={colors[groups.findIndex(g=>g.includes(i))]}/><text style={{fill:'white'}} y="4" textAnchor="middle">{p.id}</text></g>)}
          </svg>
          <div className="mp-coords">{data.map(p=><span key={p.id}>{p.id} ({p.x}, {p.y})</span>)}</div>
        </>}
        {round>0 && <Dendrogram hideCutLabel labels={data.map(p=>p.id)} metric={metric} merges={merges.slice(0,round)} max={Math.ceil(merges[round-1].height*1.24)} cut={done?level:undefined}/>}
        {!done && <div className="agg-groups">{groups.map((g,i)=><span key={i} style={{borderColor:colors[i]}}>{name(g)}</span>)}</div>}
      </section>
      <section className="agg-box" key={round}>
        {!done?<>
          <h3>รอบที่ {round+1} จาก 3 · {metric}</h3>
          {!ready && <p>{round===0 && !ready ? "ขั้นที่ 2 · " : ""}เลือกช่องของแต่ละคู่ ดูสูตรด้านล่าง แล้วกรอกค่า ปัดเฉพาะคำตอบสุดท้ายเป็นทศนิยม 2 ตำแหน่ง{round>0?' ช่องเดิมใช้ค่าจากรอบก่อน':''}</p>}
          <form onSubmit={e=>{e.preventDefault();check(true);tell(rows.every(valid)?'ถูกครบแล้ว เลือกคู่ที่มีค่าต่ำสุด':'ตรวจช่องที่ยังไม่ถูก ลองกดดูวิธีคิดของคู่นั้น')}}>
          {rows.map((row,i)=><div className="mp-row" key={row.id}>
            <label htmlFor={'pair'+i}>{row.id}</label>
            <input id={'pair'+i} inputMode="decimal" autoComplete="off" value={values[row.id]??''} readOnly={ready} aria-invalid={checked&&!valid(row)} onFocus={()=>focus(i)} onChange={e=>{write({...values,[row.id]:e.target.value});tell('')}}/>
            {ready?<button type="button" onClick={()=>merge(row.id)}>รวมคู่นี้</button>:<button type="button" aria-pressed={hint===i} onClick={()=>focus(i)}>{checked?(valid(row)?'✓ ถูก':'ลองใหม่'):'วิธีคิด'}</button>}
          </div>)}
          {!ready && <button className="button primary" type="submit">ตรวจคำตอบ</button>}
          </form>
          <div role="status">{msg}</div>
          <div className="mp-hint"><strong>วิธีคิด · {current.id}</strong><div>{ward?'หาค่าเฉลี่ย X และ Y ของแต่ละกลุ่ม แล้วใช้จำนวนสมาชิกถ่วงน้ำหนักผลต่างกำลังสอง':'d = √[(X₁ − X₂)² + (Y₁ − Y₂)²]'}</div>
          <details key={current.id}><summary>ดูวิธีทำทีละขั้นและเฉลย</summary><PairSteps a={current.a} b={current.b} method={method} data={data}/><small>แสดงค่าประมาณเพื่อให้อ่านง่าย เวลาคำนวณให้ใช้ค่าเต็มจนถึงขั้นสุดท้าย</small></details></div>
        </>:<>
          <h3>รวมครบทั้ง 3 รอบแล้ว</h3>
          {merges.map((m,i)=><p key={i}>รอบ {i+1} · {pair(m.left,m.right)} ที่ระดับ <strong>{rounded(m.height)}</strong></p>)}
          <h4>ตัดที่ระดับ {level} จะได้กี่กลุ่ม</h4>
          <p>ลองนับกิ่งแนวตั้งที่เส้นประตัดผ่าน</p>
          <div className="agg-toolbar">{[1,2,3,4].map(n=><button key={n} className="button secondary" onClick={()=>{pass(n===shown.length);tell(n===shown.length?'ถูกต้อง · '+shown.map(name).join(' และ '):'ลองนับกิ่งอีกครั้ง')}}>{n} กลุ่ม</button>)}</div>
          <div role="status">{msg}</div>
          {won && <button className="button primary" onClick={()=>{move(3-cut);pass(false);tell('')}}>ลองตัดอีกระดับ</button>}
        </>}
      </section>
    </div>
  </>;
}
