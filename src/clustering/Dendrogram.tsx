import { rounded } from './agglomerativeMath';
import type { Merge } from './agglomerativeMath';
import './agglomerative.css';

export function Dendrogram({ labels, merges, max, cut, metric = 'ระยะทาง', showTicks = false }: {
  labels: string[];
  merges: Merge[];
  max: number;
  cut?: number;
  metric?: string;
  showTicks?: boolean;
}) {
  const height = (value: number) => 167 - 130 * value / max;
  const columns = labels.map((_, i) => 65 + 220 * i / (labels.length - 1));
  const nodes = new Map(columns.map((x, i) => [String(i), { x, y: height(0) }]));
  const key = (items: number[]) => [...items].sort((a, b) => a - b).join(',');
  const ticks = showTicks ? Array.from({ length: Math.floor(max) + 1 }, (_, i) => i) : [0, max];
  return <svg className="agg-tree" viewBox="0 0 326 200" role="img" aria-label={`เดนโดรแกรม ${merges.map(({ left, right, height }) => `${left.map(i => labels[i]).join('')} กับ ${right.map(i => labels[i]).join('')} ที่ระดับ ${rounded(height)}`).join('; ')}${cut == null ? '' : ` ตัดที่ระดับ ${rounded(cut)}`}`}>
    <text x="7" y="16">{metric}</text>
    {ticks.map(tick => <g key={tick}><path d={`M38 ${height(tick)}H310`} stroke="#e9e2f6"/><text x="32" y={height(tick) + 4} textAnchor="end">{rounded(tick)}</text></g>)}
    <path d="M38 31V167H310" fill="none" stroke="#817398"/>
    {labels.map((label, i) => <text key={label} x={columns[i]} y={188} textAnchor="middle">{label}</text>)}
    {merges.map(({ left, right, height: value }, i) => {
      const a = nodes.get(key(left))!, b = nodes.get(key(right))!;
      const y = height(value);
      nodes.set(key([...left, ...right]), { x: (a.x + b.x) / 2, y });
      return <g key={i}>
        <path d={`M${a.x} ${a.y}V${y}H${b.x}V${b.y}`} stroke="#6a3bc8" strokeWidth={3} fill="none"/>
        {!showTicks && <text x={(a.x + b.x) / 2} y={y - 5} textAnchor="middle">{rounded(value)}</text>}
      </g>;
    })}
    {cut != null && <g><path d={`M38 ${height(cut)}H310`} stroke="#b34a12" strokeWidth={2} strokeDasharray="6 4"/><text x="309" y={height(cut) - 6} textAnchor="end" fill="#9a4010">เส้นตัด {rounded(cut)}</text></g>}
  </svg>;
}
