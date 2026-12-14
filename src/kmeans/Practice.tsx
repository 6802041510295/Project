import type { Dataset } from './practiceData';
import { useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { Scatter } from './Charts';
import { colors, coords, format, squared } from './math';
import type { Point, Position, Round } from './math';

const titles = ['คำนวณระยะทาง', 'เลือกกลุ่ม', 'หา Centroid ใหม่'];
const matches = (value: string, expected: number) =>
  value.trim() !== '' && Number.isFinite(Number(value)) && Math.abs(Number(value) - expected) <= .00500001;

const distanceLabels = { correct: 'ถูกต้อง', wrong: 'ยังไม่ถูก', missing: 'ยังไม่ได้กรอก' };
type DistanceCheck = keyof typeof distanceLabels;

type PointEdit = {
  label: string;
  position?: Position;
  onPick: (position: Position) => void;
  onSave: () => void;
  onCancel: () => void;
};

export default function KMeansPractice({ dataset, points, rounds, graphRef, pointEdit, pointNotice }: {
  dataset: Dataset;
  points: Point[];
  rounds: Round[];
  graphRef: RefObject<HTMLDivElement | null>;
  pointEdit?: PointEdit;
  pointNotice: string;
}) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [pointIndex, setPointIndex] = useState(0);
  const [showDistances, setShowDistances] = useState(false);
  const [stage, setStage] = useState(0);
  const [distances, setDistances] = useState<string[]>([]);
  const [distanceChecks, setDistanceChecks] = useState<(DistanceCheck | undefined)[]>([]);
  const [choice, setChoice] = useState('');
  const [coordinates, setCoordinates] = useState(['', '']);
  const [clickTolerance, setClickTolerance] = useState<number>();
  const [feedback, setFeedback] = useState('');
  const [correct, setCorrect] = useState(false);
  const round = rounds[roundIndex];
  const centroidLabels = round.centers.map((_, index) => `C${index + 1}`);
  const palette = round.centers.map((_, index) => colors[index] ?? `hsl(${Math.round(index * 137.508) % 360} 68% 38%)`);
  const point = points[pointIndex];
  const group = round.assigned[pointIndex];
  const expectedCenter = round.updated[group];
  const finished = stage === titles.length;
  const nextRound = roundIndex + 1 < rounds.length;
  const pickingCenter = stage === 2 && !correct;
  const pickedCenter = clickTolerance === undefined ? undefined : { x: Number(coordinates[0]), y: Number(coordinates[1]) };

  function pickCenter(position: Position, unitsPerPixel: number) {
    setCoordinates([String(position.x), String(position.y)]);
    setClickTolerance(Math.max(.00500001, 8 * unitsPerPixel));
    setFeedback('');
  }

  function restart(nextPoint = pointIndex) {
    setPointIndex(nextPoint);
    setStage(0);
    setDistances([]);
    setDistanceChecks([]);
    setChoice('');
    setCoordinates(['', '']);
    setClickTolerance(undefined);
    setCorrect(false);
    setFeedback('');
  }

  function advance() {
    setStage(current => current + 1);
    setFeedback('');
    setCorrect(false);
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stage === 0) {
      const results = round.distances[pointIndex].map<DistanceCheck>((distance, i) => {
        const answer = distances[i] ?? '';
        if (!answer.trim()) return 'missing';
        return matches(answer, distance) ? 'correct' : 'wrong';
      });
      setDistanceChecks(results);
      const rightCount = results.filter(result => result === 'correct').length;
      if (rightCount < results.length) {
        setFeedback(`ถูก ${rightCount} จาก ${results.length} ค่า · แก้หรือเติมช่องที่มีเครื่องหมาย แล้วกดตรวจอีกครั้ง`);
        return;
      }
    } else if (stage === 1) {
      if (choice === '') { setFeedback('เลือกกลุ่มก่อนตรวจ'); return; }
      if (Number(choice) !== group) { setFeedback('ลองเทียบระยะที่คำนวณแล้ว เลือกกลุ่มที่มีระยะน้อยที่สุด'); return; }
    } else {
      if (coordinates.some(value => !value.trim())) { setFeedback('เลือกตำแหน่ง Centroid ใหม่บนกราฟ หรือกรอกพิกัดให้ครบทั้งสองแกน'); return; }
      if (pickedCenter && clickTolerance !== undefined) {
        if (Math.hypot(pickedCenter.x - expectedCenter.x, pickedCenter.y - expectedCenter.y) > clickTolerance) {
          setFeedback('ตำแหน่งที่เลือกยังห่างจาก Centroid ใหม่ ลองหาค่าเฉลี่ย X และ Y ของสมาชิกกลุ่ม แล้วเลือกอีกครั้ง');
          return;
        }
      } else {
        const retry = [expectedCenter.x, expectedCenter.y].flatMap((value, i) =>
          matches(coordinates[i], value) ? [] : [i === 0 ? 'X' : 'Y']);
        if (retry.length) { setFeedback(`ลองหาค่าเฉลี่ยแกน ${retry.join(' และ ')} อีกครั้ง โดยหารด้วยจำนวนสมาชิกในกลุ่ม`); return; }
      }
    }
    setCorrect(true);
    setFeedback(stage === 0 ? 'ระยะทางถูกต้องครบทุก Centroid'
      : stage === 1 ? `ถูกต้อง จุด ${point.id} อยู่ในกลุ่ม C${group + 1}`
        : `ถูกต้อง Centroid ใหม่ของกลุ่ม C${group + 1} คือ ${coords(expectedCenter)}`);
  }

  return <section className="km-practice" aria-labelledby="km-practice-title">
    <h3 id="km-practice-title">แบบฝึกหัด</h3>
    <ol className="km-stages" aria-label="ลำดับแบบฝึกหัด">
      {titles.map((title, i) => <li key={title} aria-current={i === stage ? 'step' : undefined}>{i + 1}. {title}</li>)}
    </ol>
    <div className="km-card-grid km-two km-example-grid">
      <div className="km-graph-card km-practice-graph" ref={graphRef} tabIndex={-1}>
        {stage < 2 && !pointEdit && <label className="km-practice-graph-toggle">
          <input type="checkbox" checked={showDistances} onChange={event => setShowDistances(event.target.checked)}/>
          แสดงเส้นระยะทาง
        </label>}
        {pointEdit ? <div className="km-graph-picker">
          <strong>{pointEdit.label}</strong>
          <p className="km-small" role="status">{pointEdit.position ? `พิกัดที่เลือก ${coords(pointEdit.position)}` : 'คลิกหรือแตะตำแหน่งบนกราฟ'}</p>
          <div className="km-actions">
            <button type="button" className="button primary" disabled={!pointEdit.position} onClick={pointEdit.onSave}>บันทึกตำแหน่ง</button>
            <button type="button" className="button secondary" onClick={pointEdit.onCancel}>ยกเลิก</button>
          </div>
        </div> : (pickingCenter || pointNotice) && <div className="km-graph-picker" role="status">
          {pickingCenter ? (pickedCenter ? `พิกัดที่เลือก ${coords(pickedCenter)}` : 'คลิกหรือแตะกราฟเพื่อเลือกตำแหน่ง Centroid ใหม่') : pointNotice}
        </div>}
        <Scatter label={`กราฟ${dataset.subject} และ Centroid แกน X คือ ${dataset.xLabel} แกน Y คือ ${dataset.yLabel}`} points={points}
          centers={finished ? round.updated : round.centers} bounds={round.centers} selected={pointIndex} palette={palette}
          centroidLabels={centroidLabels}
          groups={stage >= 2 ? round.assigned : undefined} previous={finished ? round.centers : undefined}
          showDistances={showDistances && stage < 2 && !pointEdit} onSelect={stage === 0 && !correct && !pointEdit ? restart : undefined}
          placement={pointEdit ?? (stage === 2
            ? { position: correct ? expectedCenter : pickedCenter, onPick: pickingCenter ? pickCenter : undefined }
            : undefined)}/>
        <p className="km-legend">● {dataset.subject} · × Centroid</p>
        <p className="km-small km-customer-graph-units"><b>X</b> {dataset.xLabel} · <b>Y</b> {dataset.yLabel}</p>
      </div>
      <div className="km-calculation km-practice-panel">
        <div aria-live="polite">
          <p className="km-small">รอบที่ {roundIndex + 1}{!finished && ` · ขั้น ${stage + 1} จาก ${titles.length}`}</p>
          <h4>{finished ? 'ตรวจผลของรอบนี้' : titles[stage]}</h4>
        </div>
        {finished ? <>
          <p>จุด {point.id} อยู่ในกลุ่ม C{group + 1} · Centroid ของกลุ่ม {coords(round.centers[group])} → <strong>{coords(expectedCenter)}</strong></p>
          <p className="km-status">ค่าเฉลี่ยของกลุ่มนี้ · {dataset.id==='mall' ? <>อายุ {format(expectedCenter.x*2+18)} ปี · ยอดซื้อ {format(expectedCenter.y*500)} บาท</> : <>{dataset.xLabel} = {format(expectedCenter.x)} · {dataset.yLabel} = {format(expectedCenter.y)}</>}</p>
          <p>{round.stable ? 'Centroid ทุกตัวคงที่แล้ว จึงหยุดจัดกลุ่ม'
            : nextRound ? 'ยังมี Centroid ขยับ รอบถัดไปใช้พิกัดใหม่ของทุกกลุ่ม'
              : 'ถึงจำนวนรอบสูงสุดของการทดลองแล้ว'}</p>
          <div className="km-actions">
            {nextRound && <button type="button" className="button primary" onClick={() => { setRoundIndex(index => index + 1); restart(); }}>ฝึกรอบถัดไป</button>}
            <button type="button" className="button secondary" onClick={() => restart()}>ลองจุดอื่นในรอบนี้</button>
          </div>
        </> : <form onSubmit={check} noValidate>
          {stage === 0 && <>
            <label>{dataset.subject}ที่ต้องการคำนวณ<select value={pointIndex} disabled={correct} onChange={event => restart(Number(event.target.value))}>
              {points.map((member, i) => <option key={member.id} value={i}>{member.id} {coords(member)}</option>)}
            </select></label>
            <p className="km-status">{dataset.subject} <strong>{point.id}</strong> · {dataset.xLabel} = {format(point.x)} · {dataset.yLabel} = {format(point.y)} · พิกัด {coords(point)}</p>
            <p>ใช้พิกัดบนกราฟวัดระยะถึง Centroid ทุกตัว ปัดคำตอบเป็นทศนิยม 2 ตำแหน่งได้</p>
            <p className="km-formula">ระยะ = √[(x₂ − x₁)² + (y₂ − y₁)²]</p>
            <fieldset disabled={correct}>
              <legend>ระยะทางถึง Centroid</legend>
              {round.centers.map((center, i) => {
                const result = distanceChecks[i];
                const statusId = `km-practice-distance-check-${i}`;
                const expected = round.distances[pointIndex][i];
                const rounded = expected.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                return <div key={i} className="km-practice-distance" data-result={result}>
                  <label>
                    <span className="km-practice-distance-label">
                      ถึง C{i + 1} {coords(center)}
                      {result && <span className="km-practice-distance-status" id={statusId}>{distanceLabels[result]}</span>}
                    </span>
                    <input aria-label={`ระยะถึง C${i + 1}`} type="number" step="any" inputMode="decimal" min={0}
                      aria-invalid={result === 'wrong' || result === 'missing' ? true : undefined}
                      aria-describedby={result ? statusId : undefined}
                      value={distances[i] ?? ''} onChange={event => {
                        const value = event.target.value;
                        setDistances(current => round.centers.map((_, j) => j === i ? value : current[j] ?? ''));
                        setDistanceChecks(current => current.map((status, j) => j === i ? undefined : status));
                        setFeedback('');
                      }}/>
                  </label>
                  {result && <details className="km-practice-distance-work">
                    <summary>ดูวิธีคำนวณ C{i + 1}</summary>
                    <p>จุด {point.id} {coords(point)} ถึง C{i + 1} {coords(center)}</p>
                    <p className="km-practice-equation">
                      d = √[({format(center.x)} − ({format(point.x)}))² + ({format(center.y)} − ({format(point.y)}))²]
                      {' = √'}{format(squared(point, center))}
                    </p>
                    <p>คำตอบเมื่อปัด 2 ตำแหน่ง <strong>{rounded}</strong></p>
                  </details>}
                </div>;
              })}
            </fieldset>
          </>}
          {stage === 1 && <>
            <p>ระยะของจุด {point.id} ที่ตรวจแล้วคือ {round.distances[pointIndex].map((value, i) => `C${i + 1} ≈ ${format(value)}`).join(' · ')}</p>
            <p className="km-small">ถ้าระยะต่ำสุดเท่ากัน ให้เลือกกลุ่มที่มีหมายเลขน้อยที่สุด</p>
            <label>กลุ่มของจุด {point.id}<select value={choice} disabled={correct} onChange={event => { setChoice(event.target.value); setFeedback(''); }}>
              <option value="">เลือกกลุ่ม</option>
              {round.centers.map((_, i) => <option value={i} key={i}>C{i + 1}</option>)}
            </select></label>
          </>}
          {stage === 2 && <>
            <p>เมื่อจัดทุกจุดด้วยวิธีเดียวกัน กลุ่ม C{group + 1} มีสมาชิก {round.groups[group].length} จุด</p>
            <ul className="km-formula-rank">{round.groups[group].map(member =>
              <li key={member.id}>{member.id} {coords(member)}</li>)}</ul>
            <p>เฉลี่ย X และ Y แยกกัน แล้วเลือกตำแหน่งที่ได้บนกราฟ</p>
            {!correct && <details className="km-coordinate-entry">
              <summary>กรอกพิกัดด้วยตัวเลข</summary>
              <fieldset>
                <legend>พิกัด Centroid ใหม่</legend>
                {['X', 'Y'].map((axis, i) => <label key={axis}>พิกัด {axis}<input aria-label={`Centroid ใหม่แกน ${axis}`}
                  type="number" step="any" inputMode="decimal" value={coordinates[i]} onChange={event => {
                    const value = event.target.value;
                    setCoordinates(current => current.map((item, j) => j === i ? value : item));
                    setClickTolerance(undefined);
                    setFeedback('');
                  }}/></label>)}
              </fieldset>
            </details>}
          </>}
          {feedback && <p className="km-status" role="status">{feedback}</p>}
          <div className="km-actions">
            {correct ? <button type="button" className="button primary" onClick={advance}>ทำขั้นถัดไป</button>
              : <button type="submit" className="button primary">ตรวจคำตอบ</button>}
            {stage > 0 && <button type="button" className="button secondary" onClick={() => restart()}>เลือกจุดใหม่</button>}
          </div>
        </form>}
      </div>
    </div>
  </section>;
}
