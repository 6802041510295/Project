import { useState } from 'react';
import './agglomerative.css';

const measures = [
  { id: 'euclidean', label: 'Euclidean', description: 'วัดระยะเส้นตรงระหว่างจุด A กับ B' },
  { id: 'manhattan', label: 'Manhattan', description: 'รวมระยะที่เดินตามแกน X และ Y' },
  { id: 'cosine', label: 'Cosine Similarity', description: 'เปรียบเทียบทิศทางของเวกเตอร์จากจุดกำเนิด นิยมใช้กับเวกเตอร์คำศัพท์ของเอกสาร' },
] as const;

export function ClusteringDistance() {
  const [measure, setMeasure] = useState<typeof measures[number]>(measures[0]);
  const [x, setX] = useState(4);
  const [y, setY] = useState(6);
  const dx = x - 1, dy = y - 2;
  const bx = 44 + x * 31, by = 192 - y * 23;
  const same = x === 1 && y === 2;
  const formula = {
    euclidean: `√[(${x} − 1)² + (${y} − 2)²] = ${Math.hypot(dx, dy).toFixed(2)}`,
    manhattan: `|${x} − 1| + |${y} − 2| = ${Math.abs(dx) + Math.abs(dy)}`,
    cosine: x || y ? `(${x} + 2 × ${y}) ÷ (√5 × √(${x}² + ${y}²)) ≈ ${((x + 2 * y) / (Math.sqrt(5) * Math.hypot(x, y))).toFixed(3)}` : 'คำนวณไม่ได้เมื่อ B เป็นเวกเตอร์ศูนย์',
  };
  return <div className="agg-lesson">
    <p>ระยะทางน้อยหมายถึงจุดคล้ายกันตามมาตรวัดที่เลือก ลองใช้จุด A (1, 2) และ B (4, 6) จากตัวอย่าง แล้วขยับ B เพื่อเปรียบเทียบผล</p>
    <section className="agg-panel">
      <h3>วัดระยะและความคล้าย</h3>
      <div className="agg-toolbar" role="group" aria-label="เลือกมาตรวัด">{measures.map(item => <button key={item.id} type="button" className={`button ${item.id === measure.id ? 'primary' : 'secondary'}`} aria-pressed={item.id === measure.id} onClick={() => setMeasure(item)}>{item.label}</button>)}</div>
      <div className="agg-grid">
        <div className="agg-box"><svg viewBox="0 0 280 220" role="img" aria-label={`${measure.label} สำหรับ A (1, 2) และ B (${x}, ${y})`}>
          <path d="M44 28V192H264" fill="none" stroke="#86769e"/>
          <text x="260" y="210">X</text><text x="25" y="34">Y</text>
          <path d={measure.id === 'cosine' ? `M75 146L44 192L${bx} ${by}` : measure.id === 'manhattan' ? `M75 146H${bx}V${by}` : `M75 146L${bx} ${by}`} fill="none" stroke="#7850c5" strokeWidth="3"/>
          <circle cx="75" cy="146" r="5" fill="#246857"/><circle cx={bx} cy={by} r="5" fill="#6940c7"/>
          <text x="58" y="134">{same ? 'A = B' : 'A'}</text>{!same && <text x={bx + 7} y={by - 7}>B</text>}
        </svg></div>
        <div><p>{measure.description}</p>
          <label className="agg-cut">พิกัด X ของ B = {x}<input type="range" min="0" max="6" step="1" value={x} onChange={event => setX(Number(event.target.value))}/></label>
          <label className="agg-cut">พิกัด Y ของ B = {y}<input type="range" min="0" max="7" step="1" value={y} onChange={event => setY(Number(event.target.value))}/></label>
          <p className="agg-equation" aria-live="polite">{formula[measure.id]}</p>
          {measure.id === 'cosine' && <p>ค่ายิ่งใกล้ 1 ยิ่งมีทิศทางคล้ายกัน</p>}
        </div>
      </div>
    </section>
    <ScalingExample/>
  </div>;
}

const sample = [[25, 200000], [30, 350000], [50, 900000], [55, 950000]];
const mean = (items: number[]) => items.reduce((sum, item) => sum + item, 0) / items.length;

function ScalingExample() {
  const [mode, setMode] = useState<'raw' | 'minmax' | 'zscore'>('raw');
  function scaled(value: number, axis: number) {
    const column = sample.map(point => point[axis]);
    if (mode === 'raw') return value.toLocaleString('en-US');
    if (mode === 'minmax') {
      const min = axis === 0 ? 18 : 150000;
      const max = axis === 0 ? 60 : 1000000;
      return ((value - min) / (max - min)).toFixed(2);
    }
    const center = mean(column);
    return ((value - center) / Math.sqrt(mean(column.map(item => (item - center) ** 2)))).toFixed(2);
  }
  return <section className="agg-panel">
    <h3>ลองปรับสเกลอายุและรายได้</h3>
    <p>อายุอยู่ในช่วง 18–60 ปี ส่วนรายได้ต่อปีอยู่ในช่วง 150,000–1,000,000 บาท ผลต่างของรายได้จึงอาจมีน้ำหนักมากกว่าเมื่อคำนวณจากค่าดิบ</p>
    <div className="agg-toolbar" role="group" aria-label="วิธีปรับสเกล">
      {([['raw', 'ค่าดิบ'], ['minmax', 'Min-Max'], ['zscore', 'Z-score']] as const).map(([id, label]) => <button key={id} type="button" className={`button ${id === mode ? 'primary' : 'secondary'}`} aria-pressed={id === mode} onClick={() => setMode(id)}>{label}</button>)}
    </div>
    <p aria-live="polite">{mode === 'raw' ? 'ดูขนาดตัวเลขของแต่ละตัวแปรก่อนปรับสเกล' : mode === 'minmax' ? 'ใช้ (x − ค่าต่ำสุด) ÷ (ค่าสูงสุด − ค่าต่ำสุด) เพื่อปรับช่วงเป็น 0–1' : 'ใช้ (x − ค่าเฉลี่ย) ÷ ส่วนเบี่ยงเบนมาตรฐานของข้อมูลตัวอย่าง เพื่อให้ค่าเฉลี่ยเป็น 0 และส่วนเบี่ยงเบนมาตรฐานเป็น 1'}</p>
    <div className="assessment-table"><table><caption>ค่าของลูกค้าตัวอย่าง</caption>
      <thead><tr><th scope="col">ลูกค้า</th><th scope="col">อายุ</th><th scope="col">รายได้ต่อปี</th></tr></thead>
      <tbody>{sample.map(([age, income], i) => <tr key={age}><th scope="row">{'ABCD'[i]}</th><td>{scaled(age, 0)}</td><td>{scaled(income, 1)}</td></tr>)}</tbody>
    </table></div>
  </section>;
}

const customers = [1, 3, 9, 11];

export function ClusteringEvaluation() {
  const [point, setPoint] = useState(0);
  const [layout, setLayout] = useState<'separate' | 'overlap'>('separate');
  const xs = layout === 'separate' ? customers : [1, 8, 5, 11];
  const distance = (i: number, j: number) => Math.abs(xs[i] - xs[j]);
  const info = xs.map((_, i) => {
    const same = i ^ 1;
    const other = i < 2 ? [2, 3] : [0, 1];
    const a = distance(i, same), b = mean(other.map(j => distance(i, j)));
    return { a, b, same, other, score: (b - a) / Math.max(a, b) };
  });
  const { a, b, same, other, score } = info[point];
  const name = (i: number) => 'ABCD'[i];
  return <div className="agg-lesson">
    <div className="agg-grid">
      <div className="agg-box"><h3>Cohesion</h3><p>สมาชิกในกลุ่มเดียวกันควรอยู่ใกล้กัน ระยะเฉลี่ย a ที่ต่ำบ่งบอกว่าจุดเกาะกลุ่มดี</p></div>
      <div className="agg-box"><h3>Separation</h3><p>แต่ละกลุ่มควรอยู่ห่างกัน ค่า b คือระยะเฉลี่ยถึงกลุ่มอื่นที่ใกล้ที่สุด</p></div>
    </div>
    <section className="agg-panel">
      <h3>ทดลองคำนวณ Silhouette Score</h3>
      <p>กลุ่ม 1 คือ A และ B กลุ่ม 2 คือ C และ D ทุกจุดมี Y = 2 เลือกจุดที่ต้องการประเมิน แล้วลองเปลี่ยนตำแหน่งเพื่อดูผล</p>
      <div className="agg-toolbar" role="group" aria-label="ตำแหน่งกลุ่ม">
        <button type="button" className={`button ${layout === 'separate' ? 'primary' : 'secondary'}`} aria-pressed={layout === 'separate'} onClick={() => setLayout('separate')}>กลุ่มแยกชัด</button>
        <button type="button" className={`button ${layout === 'overlap' ? 'primary' : 'secondary'}`} aria-pressed={layout === 'overlap'} onClick={() => setLayout('overlap')}>สมาชิกปะปน</button>
      </div>
      <div className="agg-grid">
        <div className="agg-box"><svg viewBox="0 0 330 125" role="img" aria-label={xs.map((x, i) => `${name(i)} (${x}, 2)`).join(', ')}>
          <path d="M22 85H310" stroke="#a595bc"/>
          {xs.map((x, i) => <g key={i}><circle cx={21 + x * 24} cy="54" r={point === i ? 17 : 13} fill={i < 2 ? '#6940c7' : '#13705d'}/><text x={21 + x * 24} y="59" textAnchor="middle" fill="white">{name(i)}</text><text x={21 + x * 24} y="105" textAnchor="middle">{x}</text></g>)}
        </svg><div className="agg-toolbar" role="group" aria-label="เลือกจุดที่จะประเมิน">{xs.map((_, i) => <button key={i} type="button" className={`button ${point === i ? 'primary' : 'secondary'}`} aria-pressed={point === i} onClick={() => setPoint(i)}>{name(i)}</button>)}</div></div>
        <div className="agg-box" aria-live="polite"><h4>ประเมินจุด {name(point)}</h4>
          <p>a = ระยะไปยัง {name(same)} = {a}</p>
          <p>b = ระยะเฉลี่ยไปยัง {other.map(name).join(' และ ')} = ({other.map(j => distance(point, j)).join(' + ')}) ÷ 2 = {b}</p>
          <p className="agg-equation">s = (b − a) ÷ max(a, b) = ({b} − {a}) ÷ {Math.max(a, b)} = <strong>{score.toFixed(3)}</strong></p>
        </div>
      </div>
      <p>ค่าเฉลี่ยของ A–D = ({info.map(item => item.score.toFixed(3)).join(' + ')}) ÷ 4 ≈ <strong>{mean(info.map(item => item.score)).toFixed(3)}</strong></p>
      <p>ใกล้ +1 คืออยู่ในกลุ่มที่เหมาะสม · ใกล้ 0 คืออยู่ตรงรอยต่อ · ใกล้ −1 คืออาจอยู่ผิดกลุ่ม</p>
    </section>
  </div>;
}
