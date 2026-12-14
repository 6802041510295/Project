import { useState } from 'react';
import { run } from './math';
import './applications.css';

const buyers = [[20,400,600],[22,750,250],[24,600,900],[30,1200,800],[34,1800,1200],[36,2000,1000]]
  .map(([age,a,b],i)=>({id:'ABCDEF'[i],age,a,b,total:a+b,x:(age-18)/2,y:(a+b)/500}));
const rounds = run(buyers,[buyers[0],buyers[2]]);
const final = rounds[rounds.length-1];
const money = (v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:2});
const xy = ({x,y}:{x:number;y:number})=>'('+money(x)+', '+money(y)+')';
const tones = ['#2754bd','#a33c10'];
const X = (n:number)=>36+38*n;
const Y = (n:number)=>235-29*n;

export function Applications(){
  const [index,select]=useState(2);
  const [step,change]=useState(0);
  const buyer=buyers[index], round=rounds[step], group=round.assigned[index];
  return <div className="ka">
    <header><small>กรณีศึกษา • ห้างสรรพสินค้า</small>
      <h3>มีโปรโมชัน 2 แบบ ควรเสนอแบบไหนให้ใคร?</h3>
      <p>ฝ่ายการตลาดต้องการทดลองข้อเสนอที่ต่างกันกับลูกค้า 2 กลุ่ม จึงเลือก K = 2 แล้วใช้ทั้งอายุและยอดซื้อเพื่อหาลูกค้าที่มีลักษณะใกล้กัน</p>
    </header>
    <h3>1 · จากใบเสร็จสู่ข้อมูลลูกค้า</h3>
    <p>ใช้รหัสสมาชิกเชื่อมวันเกิดในทะเบียนสมาชิกกับใบเสร็จ คำนวณอายุ ณ วันสิ้นรอบ แล้วรวมยอดซื้อในช่วง 12 เดือนเดียวกันให้เหลือหนึ่งแถวต่อคน รหัส A–F ใช้ติดตามข้อมูลเท่านั้น</p>
    <p><b>เลือกลูกค้า</b> เพื่อดูที่มาของตัวเลขและติดตามจุดบนกราฟ</p>
    <table><thead><tr><th>ลูกค้า</th><th>อายุ (ปี)</th><th>ยอดซื้อ (บาท)</th><th>x</th><th>y</th></tr></thead>
      <tbody>{buyers.map((p,i)=><tr key={p.id} data-active={index===i} onClick={()=>select(i)}>
        <td><button aria-pressed={index===i} aria-label={'เลือกลูกค้า '+p.id}>{p.id}</button></td><td>{p.age}</td><td>{money(p.total)}</td><td>{p.x}</td><td>{p.y}</td>
      </tr>)}</tbody></table>
    <div className="ka-note" aria-live="polite">
      <strong>ลูกค้า {buyer.id} • ตัวอย่างใบเสร็จสมมติ 2 ใบ</strong>
      <p>{money(buyer.a)} + {money(buyer.b)} = {money(buyer.total)} บาท ในรอบ 12 เดือน</p>
      <p>x = ({buyer.age} − 18) ÷ 2 = {buyer.x}　 y = {money(buyer.total)} ÷ 500 = {buyer.y}</p>
      <b>พิกัดที่ใช้จัดกลุ่ม {xy(buyer)}</b>
    </div>
    <p>ตัวอย่างนี้กำหนดให้ 2 ปีมีระยะ 1 หน่วยบนแกน x และ 500 บาทมีระยะ 1 หน่วยบนแกน y เพื่อให้ช่วงค่าของสองแกนใกล้กัน หากใช้จำนวนบาทโดยตรง ความต่างเพียง 500 บาทจะมีน้ำหนักมากกว่าความต่างหลายปีมาก</p>
    <h3>2 · ทำไมลูกค้า C จึงย้ายกลุ่ม?</h3>
    <p>เริ่มจากใช้ A และ C เป็นจุดศูนย์กลาง ลองกดดูทีละรอบ เส้นประแสดงระยะจากลูกค้าที่เลือกถึงศูนย์กลางทั้งสอง จุดที่ใกล้ศูนย์กลางเดียวกันจะอยู่กลุ่มเดียวกัน</p>
    <div className="ka-tabs">{rounds.map((r,i)=><button key={i} aria-pressed={step===i} onClick={()=>change(i)}>รอบ {i+1} · {i===0?'เริ่มต้น':r.stable?'คงที่':'จัดใหม่'}</button>)}</div>
    <div className="ka-plot">
      <svg viewBox="0 0 442 279" role="img" aria-label={'การจัดกลุ่มรอบ '+(step+1)+' ลูกค้า '+buyer.id+' อยู่กลุ่ม '+(group+1)}>
        <text x="13" y="17">y · ยอดซื้อที่ปรับสเกลแล้ว</text>
        {[0,1,2,3,4,5,6,7].map(n=><g key={n}><path d={'M36 '+Y(n)+'h382'} stroke="#e3e6f3"/><text x="16" y={Y(n)+5}>{n}</text></g>)}
        {Array.from({length:11},(_,n)=><text key={n} x={X(n)} y="253" textAnchor="middle">{n}</text>)}
        <text x="415" y="273" textAnchor="end">x · อายุที่ปรับสเกลแล้ว</text>
        {round.centers.map((c,i)=><line key={i} x1={X(c.x)} y1={Y(c.y)} x2={X(buyer.x)} y2={Y(buyer.y)} stroke={tones[i]} strokeDasharray="5 4" strokeWidth="2"/>)}
        {buyers.map((p,i)=><g key={p.id} onClick={()=>select(i)} style={{cursor:'pointer'}} transform={'translate('+X(p.x)+' '+Y(p.y)+')'}>
          {index===i&&<circle r="17" fill="none" stroke="#532698" strokeWidth="2"/>}
          <circle r="11" fill={tones[round.assigned[i]]}/><text y="5" textAnchor="middle" fill="white">{p.id}</text></g>)}
        {round.centers.map((c,i)=><path key={i} transform={'translate('+X(c.x)+' '+Y(c.y)+')'} d="M0 -14L14 0L0 14L-14 0Z" fill="none" stroke={tones[i]} strokeWidth="2.5"/>)}
      </svg>
      <div aria-live="polite"><strong>ลูกค้า {buyer.id} {xy(buyer)} → กลุ่ม {group+1}</strong>
        {round.centers.map((c,i)=><p key={i} style={{color:tones[i]}}>◇ กลุ่ม {i+1} {xy(c)} · ระยะ {round.distances[index][i].toFixed(2)} {group===i?'✓ ใกล้ที่สุด':''}</p>)}
        <details><summary>ดูวิธีหาระยะทางยูคลิด</summary>{round.centers.map((c,i)=><p key={i}>กลุ่ม {i+1} · √[({buyer.x} − {money(c.x)})² + ({buyer.y} − {money(c.y)})²] ≈ {round.distances[index][i].toFixed(2)}</p>)}</details>
      </div>
    </div>
    <div className="ka-note"><b>เฉลี่ยพิกัดสมาชิกแต่ละกลุ่มหลังจัดรอบที่ {step+1}</b>
      {round.groups.map((g,i)=><p key={i}>กลุ่ม {i+1} · {g.map(p=>p.id).join(', ')} → ศูนย์กลาง {xy(round.updated[i])}</p>)}
      <p>{step===0?'กลุ่ม 1 มี A และ B จึงได้ x เฉลี่ย (1 + 2) ÷ 2 = 1.5 และ y เฉลี่ย (2 + 2) ÷ 2 = 2 ลองดูรอบ 2 เพื่อเทียบระยะอีกครั้ง':round.stable?'สมาชิกและศูนย์กลางไม่เปลี่ยนแล้ว จึงหยุดคำนวณ':'C ย้ายจากกลุ่ม 2 ไปกลุ่ม 1 เพราะอยู่ใกล้ศูนย์กลางใหม่ของกลุ่ม 1 มากกว่า จากนั้นคำนวณค่าเฉลี่ยใหม่อีกครั้ง'}</p>
    </div>
    <h3>3 · นำผลรอบสุดท้ายไปออกแบบโปรโมชัน</h3>
    <p>แปลงศูนย์กลางกลับเป็นหน่วยจริงด้วย อายุ = 2x + 18 และยอดซื้อ = 500y โดยใช้ค่าก่อนปัดเศษ จากนั้นทีมการตลาดจึงเลือกข้อเสนอที่จะทดลอง</p>
    <div className="ka-offers">{final.groups.map((g,i)=><article key={i} style={{borderTopColor:tones[i]}}>
      <b style={{color:tones[i]}}>กลุ่ม {i+1} · {g.map(p=>p.id).join(' / ')}</b>
      <h4>เฉลี่ย {money(final.updated[i].y*500)} บาท/ปี</h4>
      <p>อายุเฉลี่ย {money(2*final.updated[i].x+18)} ปี</p>
      <p>{i===0?'ยอดซื้อสะสมต่ำกว่าอีกกลุ่ม ลองให้คูปอง 50 บาทสำหรับการซื้อครั้งถัดไป แล้วดูว่ามีลูกค้ากลับมาซื้อใน 30 วันเพิ่มขึ้นหรือไม่':'ยอดซื้อสะสมสูงกว่าอีกกลุ่ม ลองให้คะแนนสะสมสองเท่า แล้วดูว่ากำไรต่อคนหลังหักต้นทุนคะแนนเพิ่มขึ้นหรือไม่'}</p>
    </article>)}</div>
    <p><b>จะรู้ได้อย่างไรว่าได้ผล?</b> เมื่อมีลูกค้ามากพอ ให้สุ่มแบ่งลูกค้าภายในแต่ละกลุ่มเป็นฝ่ายที่ได้รับข้อเสนอกับฝ่ายที่ไม่ได้รับ แล้วเทียบผลในช่วงเวลาเดียวกัน ข้อมูล 6 รายนี้ใช้สาธิตการแบ่งกลุ่มเท่านั้น ยังสรุปไม่ได้ว่าใครชอบโปรโมชันใด</p>
    <small>ที่มา • ใบวิเคราะห์เนื้อหา K-Means กรณีศึกษาลูกค้าห้างสรรพสินค้า ยอดแยกรายใบเสร็จและโปรโมชันเป็นตัวอย่างเพิ่มเติม ตัวเลขแสดงทศนิยมไม่เกิน 2 ตำแหน่ง</small>
  </div>
}
