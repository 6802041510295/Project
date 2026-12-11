import { useState } from 'react';
import { Scatter } from './Charts';
import { colors, coords, exampleNames, format, squared } from './math';
import type { Point, Position, Round } from './math';

type Props = {
  round: Round;
  initialRound: Round;
  points: Point[];
  selected: number;
  onSelect: (index: number) => void;
};

type Snapshot = {
  title: string;
  centers: Position[];
  assigned: number[];
  contributions: { member: Point; value: number }[][];
  subtotals: number[];
  total: number;
};

function snapshot(title: string, round: Round, centers: Position[], total: number): Snapshot {
  const contributions = round.groups.map((members, i) =>
    members.map(member => ({ member, value: squared(member, centers[i]) })));
  const subtotals = contributions.map(rows => rows.reduce((sum, row) => sum + row.value, 0));
  return { title, centers, assigned: round.assigned, contributions, subtotals, total };
}

function SquaredDistance({ point, center }: { point: Point; center: Position }) {
  return <p className="km-formula">({format(point.x)} − {format(center.x)})² + ({format(point.y)} − {format(center.y)})² = {format((point.x - center.x) ** 2)} + {format((point.y - center.y) ** 2)} = <strong>{format(squared(point, center))}</strong></p>;
}

export function WorkedWcss({ round, initialRound, points, selected, onSelect }: Props) {
  const before = snapshot('ก่อนย้าย Centroid', initialRound, initialRound.centers, initialRound.wcssBefore);
  const after = snapshot('หลังย้าย Centroid', round, round.updated, round.wcss);
  const [showAll, setShowAll] = useState(false);
  const views = [before, after];
  const point = points[selected];
  const focusGroup = after.assigned[selected];
  const palette = showAll ? colors : [colors[focusGroup]];
  const totals = views.map(view => showAll ? view.total : view.subtotals[focusGroup]);
  const max = Math.max(...totals, 1);
  const bounds = showAll ? [...before.centers, ...after.centers] : views.flatMap(view => [
    view.centers[focusGroup], ...view.contributions[focusGroup].map(row => row.member),
  ]);

  function chooseGroup(group: number) {
    setShowAll(false);
    if (group !== focusGroup) onSelect(after.assigned.indexOf(group));
  }

  return <section className="km-card km-wcss-walkthrough" aria-labelledby="km-wcss-example-title">
    <h3 id="km-wcss-example-title">WCSS ก่อนและหลังย้ายจุดศูนย์กลาง</h3>
    <div className="km-wcss-intro">
      <h4>WCSS คืออะไร</h4>
      <p>ผลรวมระยะทางกำลังสองจากทุกจุดถึงศูนย์กลางของกลุ่มตัวเอง ค่ายิ่งต่ำ จุดยิ่งอยู่ใกล้ศูนย์กลางโดยรวม</p>
      <p className="km-formula">WCSS = ∑ [(x − x<sub>c</sub>)² + (y − y<sub>c</sub>)²]</p>
      <dl className="km-wcss-symbols">
        <div><dt>(x, y)</dt><dd>จุดข้อมูล</dd></div>
        <div><dt>(x<sub>c</sub>, y<sub>c</sub>)</dt><dd>ศูนย์กลางกลุ่ม</dd></div>
        <div><dt>∑</dt><dd>รวมทุกจุด</dd></div>
      </dl>
    </div>
    <div className="km-wcss-switch" role="group" aria-label="เลือกกลุ่มที่จะเปรียบเทียบ">
      {round.groups.map((members, i) => <button type="button" className="button secondary" key={i}
        aria-pressed={!showAll && focusGroup === i} disabled={!members.length} onClick={() => chooseGroup(i)}>
        <span className="km-wcss-swatch" style={{ backgroundColor: colors[i] }} aria-hidden="true"/>
        {exampleNames.group(i)}
      </button>)}
      <button type="button" className="button secondary" aria-pressed={showAll} onClick={() => setShowAll(true)}>ทั้ง {round.groups.length} กลุ่ม</button>
    </div>
    <div className="km-wcss-pair">
      {views.map(({ title, centers, assigned, subtotals, contributions }, i) => {
        const selectedGroup = assigned[selected];
        const total = totals[i];
        const pointIndexes = points.map((_, index) => index).filter(index => showAll || assigned[index] === focusGroup);
        const plotPoints = pointIndexes.map(index => points[index]);
        const plotCenters = showAll ? centers : [centers[focusGroup]];
        const plotGroups = pointIndexes.map(index => showAll ? assigned[index] : 0);
        const plotLabels = showAll ? centers.map((_, j) => exampleNames.group(j)) : [exampleNames.group(focusGroup)];
        const terms = showAll ? subtotals : contributions[focusGroup].map(row => row.value);
        const barValues = showAll ? subtotals : [total];
        const plotSelected = pointIndexes.indexOf(selected);
        return <figure className="km-wcss-plot" key={title}>
          <figcaption>
            <h4>{title}</h4>
            <span>{showAll ? 'WCSS' : 'รวม' + exampleNames.group(focusGroup)} = <strong>{format(total)}</strong></span>
          </figcaption>
          <Scatter label={title + ' · จุดข้อมูลและระยะถึงศูนย์กลางกลุ่ม'} points={plotPoints}
            centers={plotCenters} groups={plotGroups} bounds={bounds} palette={palette} selected={plotSelected}
            onSelect={index => onSelect(pointIndexes[index])} connectMembers centroidLabels={plotLabels}/>
          {!showAll && <p className="km-wcss-center">
            <span aria-hidden="true">×</span> {i === 0 ? 'ศูนย์กลางเริ่มต้น' : 'ค่าเฉลี่ยของสมาชิก'} <strong>{coords(centers[focusGroup])}</strong>
          </p>}
          {plotSelected >= 0 && <p className="km-wcss-point" aria-live="polite">
            จุดที่เลือก <strong>{point.id}</strong> · ระยะทางกำลังสอง = <strong>{format(squared(point, centers[selectedGroup]))}</strong>
          </p>}
          <p className="km-small km-wcss-bar-label">{showAll ? 'ผลรวมทั้ง ' + round.groups.length + ' กลุ่ม' : 'ผลรวมของ' + exampleNames.group(focusGroup)}</p>
          <div className="km-wcss-track" aria-hidden="true">
            {barValues.map((value, j) => value > 0 && <span key={j}
              style={{ width: (value / max * 100) + '%', backgroundColor: palette[j] }}/>)}
          </div>
          <p className="km-wcss-equation" aria-label={'รวมระยะทางกำลังสอง ' + title}>
            {terms.map((term, j) => <span key={j}>
              {j > 0 && ' + '}
              <strong style={{ color: showAll ? palette[j] : palette[0] }}>{format(term)}</strong>
            </span>)}
            {' = '}<strong>{format(total)}</strong>
          </p>
        </figure>;
      })}
    </div>
    {!showAll && <div className="km-wcss-total" aria-label={'WCSS รวมทั้ง ' + round.groups.length + ' กลุ่ม'}>
      <span>รวมทั้ง {round.groups.length} กลุ่ม <small>K = {round.groups.length}</small></span>
      <strong>{format(before.total)} <span aria-label="ลดเหลือ">→</span> {format(after.total)}</strong>
    </div>}
    <p className="km-small">● จุดข้อมูล · × จุดศูนย์กลาง · เส้นเชื่อมแสดงระยะถึงศูนย์กลางของกลุ่ม</p>
    <details className="km-formula-key">
      <summary>ดูการแทนค่าของจุดที่เลือก</summary>
      <p>จุดที่เลือก <strong>{point.id} {coords(point)}</strong></p>
      <div className="km-wcss-pair">
        {views.map(({ title, centers, assigned }) => <div key={title} className="km-wcss-selected">
          <h4>{title} · {coords(centers[assigned[selected]])}</h4>
          <SquaredDistance point={point} center={centers[assigned[selected]]}/>
        </div>)}
      </div>
      <p className="km-small">WCSS รวมระยะทางกำลังสอง จึงไม่ต้องถอดราก</p>
    </details>
    <details className="km-formula-key">
      <summary>ดูตัวเลขของสมาชิกแต่ละกลุ่ม</summary>
      {views.map(({ title, centers, contributions, subtotals }) => <div key={title} className="km-wcss-breakdown">
        <h4>{title}</h4>
        <div className="km-wcss-groups">
          {contributions.map((rows, i) => <div key={i} className="km-wcss-group">
            <h5><strong style={{ color: colors[i] }}>{exampleNames.group(i)}</strong> · {coords(centers[i])}</h5>
            <ul aria-label={'ระยะทางกำลังสองของสมาชิก' + exampleNames.group(i)}>
              {rows.map(({ member, value }) => <li key={member.id}>
                <button type="button" aria-pressed={member.id === point.id} onClick={() => onSelect(points.indexOf(member))}>
                  <span>จุด {member.id}</span><strong>{format(value)}</strong>
                </button>
              </li>)}
            </ul>
            <p>{rows.map(row => format(row.value)).join(' + ') || '0'} = <strong>{format(subtotals[i])}</strong></p>
          </div>)}
        </div>
      </div>)}
    </details>
    <details className="km-formula-key">
      <summary>ใช้ WCSS ช่วยเลือก K อย่างไร</summary>
      <p>ทดลองหลายค่า K กับข้อมูลชุดเดิม แล้วใช้กราฟ Elbow ดูจุดที่ WCSS เริ่มลดช้าลงเมื่อเพิ่มจำนวนกลุ่ม</p>
    </details>
  </section>;
}
