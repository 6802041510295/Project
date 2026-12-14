import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import type { VideoQuestion } from './videoQuestions';
import './video-practice.css';

const points = [[30, 35], [75, 60], [40, 150], [150, 45], [190, 85], [110, 165]];
const labels = ['A','B','C','D','E','F'];
const seeds = [0, 1, 4];
const colors = ['#7547d3', '#17846f', '#b74a7f'];
const x = (value: number) => 42 + value * 1.31;
const y = (value: number) => 181 - value * .86;

function Plot({ selection, onSelect }: { selection: number | null; onSelect: (index: number) => void }) {
  return <div className="km-video-game-plot" role="group" aria-label="เลือกจุดผู้ใช้บนกราฟ">
    <svg viewBox="0 0 330 209" aria-hidden="true">
      {[0,30,60,90,120,150,180,210].map(value => <g key={value}><path d={`M${x(value)} 21V181`}/><text x={x(value)} y="197" textAnchor="middle">{value}</text></g>)}
      {[0,30,60,90,120,150,180].map(value => <g key={value}><path d={`M42 ${y(value)}H317`}/><text x="35" y={y(value)+4} textAnchor="end">{value}</text></g>)}
    </svg>
    {points.map(([px, py], i) => <button key={labels[i]} type="button" className="km-video-game-point"
      style={{ left: `${x(px)/3.3}%`, top: `${y(py)/2.09}%` }} aria-pressed={selection === i}
      aria-label={`ผู้ใช้ ${labels[i]}`} onClick={() => onSelect(i)}>{labels[i]}</button>)}
  </div>;
}

export function VideoChallenge({ question, passed, onPass, onContinue }: {
  question: VideoQuestion; passed: boolean; onPass: () => void; onContinue: () => void;
}) {
  const [selection, select] = useState<number | null>(null);
  const [seedIds, setSeeds] = useState<number[]>([]);
  const [k, setK] = useState(0);
  const [coordinates, setCoordinates] = useState({ x: '', y: '' });
  const [retry, setRetry] = useState(false);
  const { kind } = question;
  const canCheck = kind === 'setup' ? k > 0 && seedIds.length === k : kind === 'update'
    ? Boolean(coordinates.x.trim() && coordinates.y.trim()) : selection !== null;

  function choose(value: number) { select(value); setRetry(false); }
  function check() {
    if (!canCheck || passed) return;
    const correct = kind === 'setup' ? k === seeds.length && seeds.every(i => seedIds.includes(i)) : kind === 'update'
      ? Number(coordinates.x) === 75 && Number(coordinates.y) === 125 : selection === question.answer;
    setRetry(!correct);
    if (correct) onPass();
  }

  return <form className="km-video-game" onSubmit={event => { event.preventDefault(); check(); }}>
    <fieldset disabled={passed}>
      {kind === 'point' && <>
        <p className="km-small">X = TikTok · Y = Instagram · นาทีต่อวัน</p>
        <Plot selection={selection} onSelect={choose}/>
      </>}
      {kind === 'setup' && <>
        <p>เลือกจำนวนกลุ่ม K</p>
        <div className="agg-toolbar" role="group" aria-label="จำนวนกลุ่ม K">
          {[2,3,4].map(value => <button key={value} className={`button ${k === value ? 'primary' : 'secondary'}`} type="button"
            aria-pressed={k === value} onClick={() => { setK(value); setSeeds([]); setRetry(false); }}>K = {value}</button>)}
        </div>
        <p>เลือกผู้ใช้เป็นจุดศูนย์กลางเริ่มต้น {k ? `(${seedIds.length}/${k})` : ''}</p>
        <div className="agg-toolbar" role="group" aria-label="เลือกจุดศูนย์กลาง">
          {labels.map((label, i) => <button type="button" className={`button ${seedIds.includes(i) ? 'primary' : 'secondary'}`} key={label}
            disabled={!k} aria-pressed={seedIds.includes(i)} onClick={() => {
              setSeeds(previous => previous.includes(i) ? previous.filter(id => id !== i) : [...previous.slice(-(k-1)), i]); setRetry(false);
            }}>{label}</button>)}
        </div>
      </>}
      {kind === 'assign' && <>
        <p>แตะแถบเพื่อเลือกระยะจาก F ไปยังจุดศูนย์กลาง</p>
        <div className="km-video-distance-options" role="group" aria-label="ระยะจาก F">
          {seeds.map((seed, i) => {
            const distance = Math.hypot(points[5][0]-points[seed][0], points[5][1]-points[seed][1]);
            return <button type="button" key={seed} aria-pressed={selection === i} onClick={() => choose(i)}>
              <span>C{i+1} · {labels[seed]}</span><strong>{distance.toFixed(2)}</strong>
              <i aria-hidden="true" style={{ width: `${distance/160*100}%`, background: colors[i] }}/>
            </button>;
          })}
        </div>
      </>}
      {kind === 'update' && <>
        <div className="km-video-game-coordinates">
          {[1,2,5].map(i => <span key={i}>{labels[i]} ({points[i].join(', ')})</span>)}
        </div>
        <div className="km-video-game-coordinates">
          {(['x','y'] as const).map(axis => <label key={axis}>ค่าเฉลี่ย {axis.toUpperCase()}
            <input type="number" step="any" inputMode="decimal" value={coordinates[axis]} onChange={event => {
              setCoordinates({ ...coordinates, [axis]: event.target.value }); setRetry(false);
            }}/></label>)}
        </div>
      </>}
      {kind === 'stop' && <>
        <table className="km-table"><thead><tr><th scope="col">กลุ่ม</th><th scope="col">รอบ 2</th><th scope="col">รอบ 3</th></tr></thead>
          <tbody>{['A, B','C, F','D, E'].map((members, i) => <tr key={members}><th scope="row">{i+1}</th><td>{members}</td><td>{members}</td></tr>)}</tbody>
        </table>
        <div className="agg-toolbar" role="group" aria-label="ตัดสินใจว่าจะจัดกลุ่มต่อหรือหยุด">
          {question.options.map((option, i) => <button type="button" className={`button ${selection === i ? 'primary' : 'secondary'}`}
            key={option} aria-pressed={selection === i} onClick={() => choose(i)}>{option}</button>)}
        </div>
      </>}
    </fieldset>
    {passed && <p className="agg-game-success" role="status"><CircleCheck size={17}/> ผ่านด่าน · {question.explanation}</p>}
    {retry && <p className="agg-game-retry" role="status">ลองอีกครั้ง · {question.hint}</p>}
    <div className="km-actions">{passed
      ? <button type="button" className="button primary" onClick={onContinue}>เล่นวิดีโอต่อ</button>
      : <button type="submit" className="button primary" disabled={!canCheck}>ตรวจคำตอบ</button>}</div>
  </form>;
}
