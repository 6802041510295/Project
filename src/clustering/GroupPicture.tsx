import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { mergeClusters, clusterName, points } from './agglomerativeMath';
import './groupPicture.css';

const {stages,merges}=mergeClusters('single');
const palette=['#7042ca','#2467bc','#087c72','#bd5028'];
const up=['แยกจุดละกลุ่ม','รวม A กับ B','รวม C กับ D','รวม AB กับ CD'];
const down=['เริ่มจากกลุ่มเดียว','แยก AB กับ CD','แยก C กับ D','แยก A กับ B'];

function Diagram({step,reverse=false}:{step:number;reverse?:boolean}){
 const active=reverse?3-step:step;
 const accent=reverse?'#067669':'#6333be';
 return <section className="gp-card" style={{borderColor:reverse?'#bce7de':'#d9ccfa'}}>
   <header style={{color:accent}}><strong>{reverse?'Divisive':'Agglomerative'}</strong><span>{reverse?'↓ แยกกลุ่ม':'↑ รวมกลุ่ม'}</span></header>
   <svg viewBox="0 0 374 308" role="img" aria-label={stages.map((_,i)=>stages[reverse?3-i:i].map(clusterName).join(' และ ')).join(' แล้ว ')}>
    {stages.map((groups,i)=>{
      const y=268-i*76;
      return <g key={i}>
        {i===active && <rect className="gp-focus" x="1" y={y-32} width="372" height="64" rx="14" fill={reverse?'#e1f8f2':'#efe9ff'} stroke={accent}/>}
        <text x="42" y={y+5} textAnchor="middle" fontSize="15" fontWeight="600" fill={i===active?accent:'#53617a'}>{groups.length} กลุ่ม</text>
        {groups.map(g=>{
          const x=107+76*g[0], w=(g.length-1)*76, color=palette[g[0]];
          return <g key={clusterName(g)}>
            <rect x={x-26} y={y-25} width={w+52} height="50" rx="25" fill={color} fillOpacity=".1" stroke={color} strokeWidth="1.6"/>
            {w>0 && <path d={`M${x} ${y}h${w}`} stroke={color} strokeWidth="3"/>}
            {g.map(k=><g key={k}><circle cx={107+76*k} cy={y} r="16" fill={color}/><text x={107+76*k} y={y+6} textAnchor="middle" style={{fill:'white',fontWeight:600,fontSize:16}}>{points[k].id}</text></g>)}
          </g>
        })}
        {i<3 && <path transform={`translate(${[145,297,221][i]} ${y-38}) scale(1 ${reverse?-1:1})`} d="M0 8V-7M-6 -1L0 -7L6 -1" fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>}
      </g>
    })}
   </svg>
   <footer style={{color:accent}}>{(reverse?down:up)[step]}</footer>
 </section>
}

export function GroupPicture({principle=false}:{principle?:boolean}){
 const [step,set]=useState(0);
 const m=merges[step];
 const a=m?.left.at(-1)??0,b=m?.right[0]??3;
 const x=(i:number)=>35+(points[i].x-1)*27;
 return <div className="gp">
  {principle?<section className="gp-card">
    <header><strong>Single Linkage</strong><span>รวมคู่ที่ใกล้ที่สุด</span></header>
    <svg viewBox="0 0 370 146" role="img" aria-label={m?points[a].id+' ถึง '+points[b].id+' ระยะ '+m.height:'รวมเป็นกลุ่มเดียว'}>
      <path d="M19 106H351" stroke="#b9b2ca"/>
      {m && <g key={step} className="gp-focus"><path d={`M${x(a)} 46V35H${x(b)}V46`} stroke="#6939bd" strokeWidth="2" fill="none"/><text x={(x(a)+x(b))/2} y="24" textAnchor="middle" fill="#6235ad" fontSize="16">ระยะ {m.height}</text></g>}
      {stages[step].map(g=><rect key={clusterName(g)} x={x(g[0])-24} y="51" height="48" width={x(g[g.length-1])-x(g[0])+48} rx="24" fill={palette[g[0]]} fillOpacity=".12" stroke={palette[g[0]]}/>)}
      {points.map((p,i)=><g key={i}><circle cx={x(i)} cy="75" r="16" fill={palette[stages[step].find(g=>g.includes(i))![0]]}/><text x={x(i)} y="81" textAnchor="middle" style={{fill:'white'}}>{p.id}</text><text x={x(i)} y="127" textAnchor="middle">{p.x}</text></g>)}
    </svg>
    <footer>{m?<> {points[b].x} − {points[a].x} = {m.height}　→　{up[step+1]}</>:'A B C D อยู่กลุ่มเดียวกันแล้ว'}</footer>
  </section>:<div className="gp-pair"><Diagram step={step}/><Diagram step={step} reverse/></div>}
  <div className="gp-nav">
    <button disabled={!step} onClick={()=>set(step-1)} aria-label="ย้อนหนึ่งขั้น"><ArrowLeft size={18}/></button>
    <span aria-live="polite">{step===0?'เริ่มต้น':'รอบที่ '+step+' / 3'}</span>
    <button onClick={()=>set((step+1)%4)}>{step===3?'เริ่มใหม่':principle?'รวมกลุ่ม':'ขั้นถัดไป'}{step===3?<RotateCcw size={17}/>:<ArrowRight size={17}/>}</button>
  </div>
 </div>
}
