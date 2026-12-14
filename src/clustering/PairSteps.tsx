import { clusterDistance, clusterName, distance, rounded, type Cluster, type Linkage, points } from './agglomerativeMath';

export function PairSteps({a,b,method,data=points}:{a:Cluster;b:Cluster;method:Linkage;data?:typeof points}){
  const pairs=a.flatMap(i=>b.map(j=>({p:data[i],q:data[j],d:distance(i,j,data)})));
  const answer=rounded(clusterDistance(a,b,method,data));
  const mean=(g:Cluster,k:'x'|'y')=>g.reduce((s,i)=>s+data[i][k],0)/g.length;
  const dx=mean(a,'x')-mean(b,'x'), dy=mean(a,'y')-mean(b,'y');
  const ward=method==='ward';
  return <ol className="pair-steps">
    <li><strong>อ่านพิกัด X และ Y</strong>
      {[a,b].map(g=><div key={clusterName(g)}>กลุ่ม {clusterName(g)} · {g.map(i=>data[i].id+' ('+data[i].x+', '+data[i].y+')').join(' และ ')}</div>)}
    </li>
    {ward?<>
      <li><strong>หาค่าเฉลี่ยแยกตามแกน</strong>
        {[a,b].map(g=><div key={clusterName(g)}>{clusterName(g)} · {(['x','y'] as const).map(k=>k.toUpperCase()+' = ('+g.map(i=>data[i][k]).join(' + ')+') ÷ '+g.length+' ≈ '+rounded(mean(g,k))).join('  และ  ')}</div>)}
      </li>
      <li><strong>หาผลต่างของค่าเฉลี่ย แล้วยกกำลังสอง</strong>
        <div>ΔX ≈ {rounded(dx)} · ΔY ≈ {rounded(dy)}</div>
        <div>ΔX² + ΔY² ≈ {rounded(dx*dx+dy*dy)}</div>
      </li>
      <li><strong>คำนวณ WCSS ที่เพิ่มขึ้น</strong>
        <div>ใช้จำนวนสมาชิก {a.length} และ {b.length} มาถ่วงน้ำหนัก</div>
        <div>[({a.length} × {b.length}) ÷ ({a.length} + {b.length})] × (ΔX² + ΔY²) ≈ <b>{answer}</b></div>
      </li>
    </>:<>
      <li><strong>จับคู่สมาชิกข้ามกลุ่ม แล้วลบพิกัดแกนเดียวกัน</strong>
        {pairs.map(({p,q})=><div key={p.id+q.id}>{p.id}{q.id} · ΔX = {p.x} − {q.x} = {p.x-q.x} และ ΔY = {p.y} − {q.y} = {p.y-q.y}</div>)}
      </li>
      <li><strong>ยกกำลังสอง บวกกัน แล้วถอดราก</strong>
        {pairs.map(({p,q,d})=><div key={p.id+q.id}>{p.id}{q.id} = √[({p.x-q.x})² + ({p.y-q.y})²] = √{(p.x-q.x)**2+(p.y-q.y)**2} {Number.isInteger(d)?'=':'≈'} {rounded(d)}</div>)}
      </li>
      <li><strong>{pairs.length===1?'มีคู่เดียว ใช้ระยะนี้ได้เลย':method==='single'?'Single ใช้ระยะสั้นที่สุด':method==='complete'?'Complete ใช้ระยะยาวที่สุด':'Average บวกทุกระยะแล้วหารด้วยจำนวนคู่'}</strong>
        {pairs.length>1 && <div>{method==='average'?'('+pairs.map(t=>rounded(t.d)).join(' + ')+') ÷ '+pairs.length:'เปรียบเทียบ '+pairs.map(t=>rounded(t.d)).join(' กับ ')}</div>}
        ระยะระหว่าง {clusterName(a)} กับ {clusterName(b)} ≈ <b>{answer}</b>
      </li>
    </>}
  </ol>
}
