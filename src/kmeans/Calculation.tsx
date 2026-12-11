import { colors, coords, data, exampleNames, format } from './math';
import type { Point, Round } from './math';

export function DistanceTable({ points = data, round, showDistances = true, showGroups = true, selected, onSelect, names }: {
  names?: typeof exampleNames; points?: Point[]; round: Round; showDistances?: boolean; showGroups?: boolean; selected?: number; onSelect?: (i: number) => void;
}) {
  return <div className="km-table-scroll" tabIndex={0} role="region" aria-label="ตารางระยะทางและกลุ่มของจุด">
    <table className="km-table">
      <thead><tr><th scope="col">จุด (x, y)</th>{round.centers.map((_, j) => <th scope="col" key={j}>d ถึง {names?.centroid(j) ?? `C${j + 1}`}</th>)}<th scope="col">กลุ่ม</th></tr></thead>
      <tbody>{points.map((p, i) => <tr key={p.id} className={selected === i ? 'km-selected-row' : undefined}>
        <th scope="row">{onSelect ? <button aria-pressed={selected === i} type="button" onClick={() => onSelect(i)}>{p.id} <span>{coords(p)}</span></button> : `${p.id} ${coords(p)}`}</th>
        {round.distances[i].map((d, j) => <td key={j} className={showGroups && round.assigned[i] === j ? 'km-nearest' : undefined}>{showDistances ? format(d) : '—'}</td>)}
        <td>{showGroups ? <span className="km-group-badge" style={{ color: colors[round.assigned[i]] }}>{names?.group(round.assigned[i]) ?? `C${round.assigned[i] + 1}`}</span> : '—'}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

type Props = {
  points: Point[];
  selected: number;
  onSelect: (index: number) => void;
  round: Round;
  phase: number;
};

export function Calculation({ points, selected, onSelect, round, phase }: Props) {
  const moved = phase >= 2;
  const centers = moved ? round.updated : round.centers;

  return <aside className="km-calc-panel" aria-label="สรุปผลการจัดกลุ่ม">
    {phase > 0 && <div className="km-data-card">
      <h3>ตาราง Euclidean Distance</h3>
      <DistanceTable points={points} round={round} selected={selected} onSelect={onSelect}/>
    </div>}
    <div className="km-output">
      <h3>{moved ? 'สรุป Centroid หลังอัปเดต' : 'Centroid และสมาชิก'}</h3>
      <ul>{centers.map((center, i) => {
        const group = round.groups[i];
        return <li key={i}>
          <strong style={{ color: colors[i] }}>C{i + 1}</strong> {moved ? <>{coords(round.centers[i])} → <b>{coords(center)}</b></> : coords(center)}
          {phase > 0 && <small>{group.map(item => item.id).join(', ') || 'กลุ่มว่าง ใช้ตำแหน่งศูนย์กลางเดิม'}</small>}
        </li>;
      })}</ul>
      <div className="km-formula" title="ผลรวมกำลังสองของระยะจากแต่ละจุดถึง Centroid ของกลุ่มตัวเอง">
        WCSS {moved ? 'หลังอัปเดต' : 'ก่อนอัปเดต'} · {phase ? format(moved ? round.wcss : round.wcssBefore) : '—'}
      </div>
    </div>
  </aside>;
}
