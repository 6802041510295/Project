import { useEffect, useId, useState } from 'react';
import { ArrowRight, Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import { Scatter } from './Charts';
import { DistanceTable } from './Calculation';
import { FormulaKey, formulas } from './FormulaExplorer';
import { centroidSteps, distanceSteps, number, result } from './FormulaSteps';
import { StageIndicator } from './StageIndicator';
import { WorkedWcss } from './WorkedWcss';
import type { FormulaStep } from './FormulaSteps';
import { colors, coords, data, example, exampleNames, format, initial, squared } from './math';
import type { Round } from './math';

const centroidLabels = initial.map((_, i) => exampleNames.centroid(i));
const playbackDelayMs = 2500;
const roundStages = ['distance', 'assignment', 'update', 'check'] as const;
const sequence = [
  { stage: 'initialize' as const, round: 0 },
  ...example.flatMap((_, round) => roundStages.map(stage => ({ stage, round }))),
  { stage: 'result' as const, round: example.length - 1 },
];
const titles = {
  initialize: 'กำหนด K และ Centroid เริ่มต้น',
  distance: 'คำนวณระยะจากจุดถึง Centroid',
  assignment: 'เลือกกลุ่มที่ใกล้ที่สุด',
  update: 'คำนวณ Centroid ใหม่',
  check: 'ตรวจว่า Centroid ยังขยับหรือไม่',
  result: 'สรุปผลการจัดกลุ่ม',
};

const stageIndicatorIndex: Record<keyof typeof titles, number> = {
  initialize: 0,
  distance: 1,
  assignment: 1,
  update: 2,
  check: 3,
  result: 3,
};

function CalculationSteps({ steps }: { steps: FormulaStep[] }) {
  return <ol className="km-example-calculations">{steps.map(({ title, example }) =>
    <li key={title}><strong>{title}</strong><div>{example}</div></li>
  )}</ol>;
}

function DistanceBars({ round, selected, preview }: { round: Round; selected: number; preview: boolean }) {
  const distances = round.distances[selected];
  const group = round.assigned[selected];
  const max = Math.max(...distances);
  return <>
    <h4>ระยะถึง Centroid</h4>
    <ul className="km-point-distances" aria-label="เปรียบเทียบระยะถึงแต่ละ Centroid">
      {distances.map((distance, i) => <li key={i} className={i === group ? 'km-point-nearest' : undefined}>
        <div className="km-distance-bar-label">
          <strong style={{ color: colors[i] }}>{exampleNames.centroid(i)} {coords(round.centers[i])}</strong>
          <span>{format(distance)}</span>
        </div>
        <div className="km-distance-track" aria-hidden="true">
          <span style={{ width: `${max ? distance / max * 100 : 0}%`, background: colors[i] }}/>
        </div>
      </li>)}
    </ul>
    <div className="km-example-outcome">
      <span className="km-example-badge" style={{ color: colors[group] }}>{exampleNames.group(group)}</span>
      <div><strong>ใกล้ที่สุด · {format(distances[group])} หน่วย</strong>
        <p>{preview ? 'จากตำแหน่งเริ่มต้น' : `จุด ${data[selected].id} อยู่ใน${exampleNames.group(group)}`}</p>
      </div>
    </div>
  </>;
}

function PointCoordinates({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  return <table className="km-table km-example-coordinates">
    <caption>พิกัดจุดข้อมูล A–I</caption>
    <thead><tr><th scope="col">จุดข้อมูล</th><th scope="col">X</th><th scope="col">Y</th></tr></thead>
    <tbody>{data.map((point, i) => <tr key={point.id} className={i === selected ? 'km-selected-row' : undefined}>
      <th scope="row"><button type="button" aria-pressed={i === selected} onClick={() => onSelect(i)}>{point.id}</button></th>
      <td>{format(point.x)}</td><td>{format(point.y)}</td>
    </tr>)}</tbody>
  </table>;
}

export default function WorkedExample({ active, onPractice }: { active: boolean; onPractice: () => void }) {
  const graphId = useId();
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(1);
  const [center, setCenter] = useState(0);
  const { stage, round: roundIndex } = sequence[index];
  const round = example[roundIndex];
  const point = data[selected];
  const group = round.assigned[selected];
  const updated = stage === 'update' || stage === 'check' || stage === 'result';
  const showsGroups = stage !== 'initialize' && stage !== 'distance';
  const centers = updated ? round.updated : round.centers;
  const showDistances = !updated || stage === 'result';
  const next = sequence[index + 1];
  const nextLabel = next?.stage === 'result' ? 'ดูผลสรุป'
    : next && next.round !== roundIndex ? `เริ่มรอบที่ ${next.round + 1}` : 'ถัดไป';

  const isPlaying = active && playing && Boolean(next);
  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => setIndex(current => Math.min(current + 1, sequence.length - 1)), playbackDelayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, index]);

  function selectPoint(pointIndex: number) {
    setPlaying(false);
    setSelected(pointIndex);
  }

  function reset() {
    setPlaying(false);
    setSelected(1);
    setCenter(0);
    setIndex(0);
  }

  function togglePlayback() {
    if (!next) {
      reset();
      setPlaying(true);
    } else {
      setPlaying(!isPlaying);
    }
  }

  function changeStep(delta: number) {
    setPlaying(false);
    setIndex(current => Math.min(sequence.length - 1, Math.max(0, current + delta)));
  }

  return <section className="km-example-guide" aria-label="ตัวอย่าง K-Means ทีละขั้น">
    <header className="km-formula-top km-example-header">
      <div aria-live="polite">
        <p className="km-example-progress">ขั้นที่ {index + 1} จาก {sequence.length}{stage !== 'initialize' && stage !== 'result' && ` · รอบที่ ${roundIndex + 1}`}</p>
        <h3>{titles[stage]}</h3>
      </div>
      <div className="km-actions" aria-label="เปลี่ยนขั้นตัวอย่าง">
        <button type="button" className="button secondary" onClick={togglePlayback}>
          {isPlaying ? <><Pause size={16} aria-hidden="true"/> หยุดชั่วคราว</>
            : next ? <><Play size={16} aria-hidden="true"/> เล่นอัตโนมัติ</>
              : <><RotateCcw size={16} aria-hidden="true"/> เล่นอีกครั้ง</>}
        </button>
        <button type="button" className="button secondary" onClick={reset}>
          <RotateCcw size={16} aria-hidden="true"/> เริ่มใหม่
        </button>
        <button type="button" className="button secondary" disabled={index === 0} onClick={() => changeStep(-1)}>ย้อนกลับ</button>
        {next && <button type="button" className="button primary" onClick={() => changeStep(1)}>{nextLabel}</button>}
      </div>
      <progress className="progress-bar km-guide-progress" aria-label="ความคืบหน้าการสาธิต" value={index + 1} max={sequence.length}/>
    </header>
    <StageIndicator current={stageIndicatorIndex[stage]}/>

    <section className="km-example-seeds" aria-label="ค่าเริ่มต้นของตัวอย่าง">
      <h4>ค่าเริ่มต้นของตัวอย่าง</h4>
      <dl>
        <div><dt>จำนวนกลุ่ม</dt><dd><strong>K = {initial.length}</strong></dd></div>
        {initial.map((seed, i) => <div key={seed.id}>
          <dt><strong style={{ color: colors[i] }}>{exampleNames.centroid(i)}</strong> จากจุด {seed.id}</dt>
          <dd><strong>{coords(seed)}</strong></dd>
        </div>)}
      </dl>
    </section>

    <div className="km-example-grid">
      <figure className="km-graph-card km-formula-plot km-example-chart" data-expanded={expanded}>
        <div className="km-example-chart-tools">
          <strong>กราฟจุดข้อมูล A–I</strong>
          <button type="button" className="button secondary" aria-expanded={expanded}
            aria-controls={graphId} onClick={() => setExpanded(current => !current)}>
            {expanded ? <Minimize2 size={16} aria-hidden="true"/> : <Maximize2 size={16} aria-hidden="true"/>}
            {expanded ? 'ย่อกราฟ' : 'ขยายกราฟ'}
          </button>
        </div>
        <div className="km-example-point-picker">
          <span>เลือกจุด</span>
          <div className="km-example-points" role="group" aria-label="เลือกจุดข้อมูล A–I">
            {data.map((member, i) => <button key={member.id} type="button" className="button secondary"
              aria-label={`เลือกจุด ${member.id}`} aria-pressed={i === selected} onClick={() => selectPoint(i)}
              style={{ color: showsGroups ? colors[round.assigned[i]] : undefined }}>{member.id}</button>)}
          </div>
        </div>
        <div id={graphId} className="km-example-chart-window" role="region" aria-label="กราฟจุดข้อมูลและจุดศูนย์กลาง"
          tabIndex={expanded ? 0 : undefined}>
          <Scatter label="กราฟจุด A ถึง I และ Centroid" points={data} centers={centers} bounds={initial}
            groups={showsGroups ? round.assigned : undefined} previous={stage === 'update' || stage === 'check' ? round.centers : undefined}
            selected={selected} onSelect={selectPoint} showDistances={showDistances}
            focusCenter={showDistances ? group : undefined} focusGroup={stage === 'update' ? group : undefined}
            centroidLabels={centroidLabels} labelSelection/>
        </div>
        <figcaption>● จุดข้อมูล · × จุดศูนย์กลางกลุ่ม{showDistances && ' · เส้นเข้ม = ระยะสั้นที่สุด'}{!showDistances && ' · ◌ ตำแหน่งเดิม'}
          {expanded && <span className="km-small km-example-chart-hint">เลื่อนซ้าย–ขวาเพื่อดูกราฟส่วนที่เหลือ</span>}
        </figcaption>
      </figure>

      <section className="km-calculation km-point-calculation" aria-label="ที่มาและวิธีคิดของจุดที่เลือก" aria-live="polite">
        <div className="km-example-selection">
          <h4>จุด {point.id} = {coords(point)}</h4>
          <span>จากแถว {point.id} ในตาราง</span>
        </div>
        <div className="km-example-values" aria-label="พิกัดบนแกน">
          <span>X <strong>{format(point.x)}</strong></span><span>Y <strong>{format(point.y)}</strong></span>
        </div>
        {showDistances ? <DistanceBars round={round} selected={selected} preview={stage === 'initialize' || stage === 'distance'}/> : <>
          <h4>Centroid ของ{exampleNames.group(group)}</h4>
          <div className="km-centroid-shift">
            <span>ก่อน<strong>{coords(round.centers[group])}</strong></span>
            <ArrowRight size={18} aria-hidden="true"/>
            <span>หลัง<strong style={{ color: colors[group] }}>{coords(round.updated[group])}</strong></span>
          </div>
          {stage === 'update' ? <div className="km-example-outcome">
            <div><strong>เฉลี่ย X และ Y จาก {round.groups[group].length} จุด</strong>
              <div className="km-example-members">{round.groups[group].map(member =>
                <span key={member.id} data-selected={member.id === point.id}>{member.id} {coords(member)}</span>)}</div>
            </div>
          </div> : <div className="km-example-outcome">
            <div><strong>{round.stable ? 'Centroid ทุกกลุ่มคงที่' : 'ใช้ Centroid ใหม่ในรอบถัดไป'}</strong>
              <p>จุดศูนย์กลางของ{exampleNames.group(group)} ขยับ {number(Math.sqrt(squared(round.centers[group], round.updated[group])))} หน่วย</p>
            </div>
          </div>}
        </>}
        {stage === 'result' && <div className="km-example-outcome">
          <strong>จัดกลุ่มเสร็จใน {example.length} รอบ</strong>
        </div>}
      </section>
    </div>

    {stage === 'result' && <WorkedWcss round={round} initialRound={example[0]} points={data} selected={selected} onSelect={selectPoint}/>}
    {showDistances && <details className="km-formula-key" onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
      <summary>ดูสูตรและแทนค่าระยะถึงจุดศูนย์กลางแต่ละกลุ่ม</summary>
      <div className="km-formula">{formulas.distance}</div>
      <FormulaKey topic="distance"/>
      <ul className="km-formula-rank km-example-equations">
        {round.centers.map((centroid, i) => <li key={i}>
          <strong style={{ color: colors[i] }}>{exampleNames.centroid(i)}</strong>
          <span>√[({number(centroid.x)} − {number(point.x)})² + ({number(centroid.y)} − {number(point.y)})²]
            {' = √'}{number(squared(point, centroid))} {result(round.distances[selected][i])}</span>
        </li>)}
      </ul>
      {stage === 'distance' && <>
        <label className="km-formula-select">ดูทีละขั้นสำหรับ Centroid
          <select value={center} onChange={event => setCenter(Number(event.target.value))}>
            {centers.map((position, i) => <option key={i} value={i}>{exampleNames.centroid(i)} {coords(position)}</option>)}
          </select>
        </label>
        <CalculationSteps steps={distanceSteps(point, round, selected, center, exampleNames).slice(0, 5)}/>
      </>}
    </details>}
    {stage === 'update' && <details className="km-formula-key" onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
      <summary>ดูวิธีเฉลี่ยพิกัด X และ Y</summary>
      <div className="km-formula">{formulas.centroid}</div>
      <FormulaKey topic="centroid"/>
      {round.groups.map((members, i) => <details className="km-formula-key" key={i} open={i === group}>
        <summary>{exampleNames.group(i)} · {members.map(member => member.id).join(', ')} · {coords(round.updated[i])}</summary>
        <CalculationSteps steps={centroidSteps(round, i, exampleNames)}/>
      </details>)}
    </details>}
    {(stage === 'assignment' || stage === 'result') && <details className="km-formula-key" onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
      <summary>ดูสมาชิกแต่ละกลุ่ม</summary>
      <ul className="km-formula-rank">{round.groups.map((members, i) =>
        <li key={i}><strong style={{ color: colors[i] }}>{exampleNames.group(i)}</strong> · {members.map(member => member.id).join(', ')}</li>
      )}</ul>
    </details>}
    {stage === 'result' && <div className="km-actions">
      <button type="button" className="button primary" onClick={onPractice}>ไปทำแบบฝึกหัด</button>
    </div>}
    {stage === 'assignment' && <details className="km-formula-key" onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
      <summary>ดูตารางระยะและกลุ่ม A–I</summary>
      <DistanceTable names={exampleNames} round={round} selected={selected} onSelect={selectPoint}/>
    </details>}
    <details className="km-formula-key" onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
      <summary>ดูตารางพิกัด A–I</summary>
      <PointCoordinates selected={selected} onSelect={selectPoint}/>
    </details>
  </section>;
}
