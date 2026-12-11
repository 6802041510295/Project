import { useId, useState } from 'react';
import { Scatter } from './Charts';
import { coords, format, run, squared } from './math';
import type { Point, Position, Round } from './math';

function ValueChart({ values, labels, axis, title }: { values: number[]; labels: string[]; axis: string; title: string }) {
  const id = useId();
  const ceiling = Math.max(...values, 1);
  const x = (i: number) => 68 + i * 438 / Math.max(values.length - 1, 1);
  const y = (value: number) => 157 - value / ceiling * 123;
  const stride = Math.max(1, Math.ceil(values.length / 7));
  return <svg className="km-value-chart" viewBox="0 0 535 197" role="img" aria-labelledby={id}>
    <title id={id}>{title}</title>
    {[0, .25, .5, .75, 1].map(tick => <g key={tick} className="km-gridline">
      <path d={`M68 ${y(tick * ceiling)}H506`}/>
      <text x="61" y={y(tick * ceiling) + 3} textAnchor="end">{format(tick * ceiling)}</text>
    </g>)}
    <path className="km-axis-line" d="M68 34V157H506"/>
    <text x="68" y="20">WCSS</text><text x="287" y="192" textAnchor="middle">{axis}</text>
    <polyline fill="none" stroke="#7045d8" strokeWidth="3" points={values.map((value, i) => `${x(i)},${y(value)}`).join(' ')}/>
    {values.map((value, i) => <g key={i}>
      <circle cx={x(i)} cy={y(value)} r="4" fill="#7045d8"><title>{labels[i]} · WCSS {format(value)}</title></circle>
      {(i % stride === 0 || i === values.length - 1) && <text x={x(i)} y="173" textAnchor="middle">{labels[i]}</text>}
    </g>)}
  </svg>;
}

function elbow(points: Point[], k: number) {
  return Math.min(...points.slice(0, 9).map((_, start) => {
    const chosen = [start];
    while (chosen.length < k) {
      const candidates = points.map((point, i) => chosen.includes(i) ? -1 : Math.min(...chosen.map(index => squared(point, points[index]))));
      chosen.push(candidates.indexOf(Math.max(...candidates)));
    }
    return run(points, chosen.map(index => points[index])).at(-1)!.wcss;
  }));
}

const elbowKs = [2, 3, 4];

export function WcssAnalysis({ rounds, finishedCount, points }: { rounds: Round[]; finishedCount: number; points: Point[] }) {
  const [elbowResult, setElbowResult] = useState<{ points: Point[]; values: number[] }>();
  const elbowValues = elbowResult?.points === points ? elbowResult.values : undefined;
  const values = [rounds[0].wcssBefore, ...rounds.slice(0, finishedCount).map(round => round.wcss)];
  return <section className="km-card km-analysis" aria-labelledby="km-wcss-title">
    <h3 id="km-wcss-title">WCSS ในแต่ละรอบ</h3>
    <p>WCSS รวมระยะทางกำลังสองจากแต่ละจุดถึง Centroid ของกลุ่มตัวเอง ค่าเริ่มต้นคำนวณจากกลุ่มที่ใกล้จุดศูนย์กลางเริ่มต้น</p>
    <ValueChart values={values} labels={values.map((_, i) => String(i))} axis="รอบที่ (0 = ก่อนอัปเดต)" title="กราฟ WCSS ตามรอบที่แสดงแล้ว"/>
    <details><summary>ดูค่าตัวเลขแต่ละรอบ</summary><ul className="km-analysis-values">{values.map((value, i) => <li key={i}>{i ? `รอบที่ ${i}` : 'เริ่มต้น'} · <b>{format(value)}</b></li>)}</ul></details>
    <p>ในชุดข้อมูลและการรันเดียวกัน WCSS จะลดลงหรือคงที่เมื่อจัดกลุ่มและอัปเดต Centroid ถ้าเปลี่ยนชุดข้อมูลหรือจุดเริ่มต้น ค่าเริ่มต้นและค่าท้ายการรันอาจต่างจากเดิม</p>
    <details className="km-editor">
      <summary>ลองวิเคราะห์ K ด้วย Elbow Method</summary>
      <p>กราฟ Elbow เทียบ WCSS สุดท้ายข้ามค่า K หลายค่า มองหาช่วงที่เพิ่ม K แล้ว WCSS ลดลงน้อยลง ใช้ความหมายของกลุ่มประกอบการเลือก K เพราะการเพิ่มจำนวนกลุ่มมักลด WCSS ได้อยู่แล้ว</p>
      <button type="button" className="button secondary" onClick={() => setElbowResult({ points, values: elbowKs.map(k => elbow(points, k)) })}>คำนวณ Elbow สำหรับ K = 2, 3, 4</button>
      {elbowValues && <>
        <ValueChart values={elbowValues} labels={elbowKs.map(String)} axis="จำนวนกลุ่ม K" title="กราฟ Elbow ของชุดข้อมูลปัจจุบัน"/>
        <ul className="km-analysis-values">{elbowValues.map((value, i) => <li key={i}>K = {elbowKs[i]} · <b>{format(value)}</b></li>)}</ul>
        <p className="km-small">ทดลองจุดเริ่มต้นหลายชุดแบบทำซ้ำได้สำหรับแต่ละ K แล้วใช้ WCSS ต่ำสุดจากชุดที่ลอง หากกราฟไม่มีข้อศอกชัด ให้พิจารณาความหมายและการนำกลุ่มไปใช้ด้วย</p>
      </>}
    </details>
  </section>;
}

export function Comparison({ points, seeds, rounds }: { points: Point[]; seeds: Position[]; rounds: Round[] }) {
  const last = rounds.at(-1)!;
  return <section className="km-card km-analysis" aria-labelledby="km-comparison-title">
    <h3 id="km-comparison-title">เปรียบเทียบก่อนและหลังจัดกลุ่ม</h3>
    <div className="km-card-grid km-two">
      <figure className="km-figure">
        <figcaption>ก่อนจัดกลุ่ม · Centroid เริ่มต้น</figcaption>
        <Scatter label="จุดข้อมูลก่อนจัดกลุ่มและ Centroid เริ่มต้น" points={points} centers={seeds} bounds={seeds}/>
      </figure>
      <figure className="km-figure">
        <figcaption>หลังจัดกลุ่ม · ผลรันถึงเงื่อนไขหยุด</figcaption>
        <Scatter label="กลุ่มข้อมูลหลังคำนวณและ Centroid สุดท้าย" points={points} centers={last.updated} bounds={seeds} groups={last.assigned}/>
      </figure>
    </div>
    <ul className="km-analysis-values">{seeds.map((point, i) => <li key={i}>C{i + 1} · {coords(point)} → <b>{coords(last.updated[i])}</b></li>)}</ul>
    <p><b>WCSS สุดท้าย {format(last.wcss)} · ทำงาน {rounds.length} รอบ</b>{last.stable ? ' · ลู่เข้าแล้ว' : ' · หยุดที่ขีดจำกัดรอบ'}</p>
  </section>;
}
