import { rounded } from './agglomerativeMath';
import type { Merge } from './agglomerativeMath';
import './agglomerative.css';

export function Dendrogram({ labels, merges, max, cut, metric = 'ระยะทาง', showTicks = false, hideCutLabel = false }: {
  labels: string[];
  merges: Merge[];
  max: number;
  cut?: number;
  metric?: string;
  showTicks?: boolean; hideCutLabel?: boolean;
}) {
  const height = (value: number) => 167 - 130 * value / max;
  const columns = labels.map((_, i) => 65 + 220 * i / (labels.length - 1));
  const nodes = new Map(columns.map((x, i) => [String(i), { x, y: height(0) }]));
  const key = (items: number[]) => [...items].sort((a, b) => a - b).join(',');
  const ticks = showTicks ? Array.from({ length: Math.floor(max) + 1 }, (_, i) => i) : [0, max];
  const branches = merges.map(({left,right,height:value}) => {
    const a = nodes.get(key(left))!, b = nodes.get(key(right))!;
    const y = height(value), x = (a.x+b.x)/2;
    nodes.set(key([...left,...right]), {x,y});
    return {a,b,x,y,label:rounded(value)};
  });
  const boxes: {x:number;y:number;w:number}[] = [];
  if (!showTicks) for (const branch of branches) {
    const w = 9 * branch.label.length + 8;
    const side = branch.x < 175 ? -1 : 1;
    const options = [branch.x+side*(w/2+7),branch.x-side*(w/2+7),branch.x];
    if (branch === branches.at(-1)) options.unshift(branch.x);
    const candidates = [0, -18, -36, -54, -72].flatMap(offset =>
      [...options, ...Array.from({length:54},(_,i)=>46+w/2+5*i)].map(x=>({x,y:branch.y-13+offset,w})));
    const free = candidates.find(({x,y})=>{
      const l=x-w/2-3,r=x+w/2+3,t=y-11,b=y+11;
      return l>39 && r<323 && t>19 &&
        boxes.every(q=>Math.abs(q.y-y)>19 || Math.abs(q.x-x)>(w+q.w)/2+4) &&
        branches.every(q=>
          (q.y<t || q.y>b || q.b.x<l || q.a.x>r) &&
          [q.a,q.b].every(n=>n.x<l || n.x>r || n.y<t || q.y>b));
    });
    boxes.push(free ?? candidates[0]);
  }
  return <svg className="agg-tree" viewBox="0 0 326 200" role="img" aria-label={`เดนโดรแกรม ${merges.map(({ left, right, height }) => `${left.map(i => labels[i]).join('')} กับ ${right.map(i => labels[i]).join('')} ที่ระดับ ${rounded(height)}`).join('; ')}${cut == null ? '' : ` ตัดที่ระดับ ${rounded(cut)}`}`}>
    <text x="7" y="16">{metric}</text>
    {ticks.map(tick => <g key={tick}><path d={`M38 ${height(tick)}H310`} stroke="#e9e2f6"/><text x="32" y={height(tick) + 4} textAnchor="end">{rounded(tick)}</text></g>)}
    <path d="M38 31V167H310" fill="none" stroke="#817398"/>
    {labels.map((label, i) => <text key={label} x={columns[i]} y={188} textAnchor="middle">{label}</text>)}
    {branches.map(({a,b,y},i)=><path key={i} d={`M${a.x} ${a.y}V${y}H${b.x}V${b.y}`} stroke="#6a3bc8" strokeWidth={3} fill="none"/>)}
    {cut != null && <g><path d={`M38 ${height(cut)}H310`} stroke="#b34a12" strokeWidth={2} strokeDasharray="6 4"/>{!hideCutLabel && <text x="309" y="16" textAnchor="end" fill="#9a4010">เส้นตัด {rounded(cut)}</text>}</g>}
    {boxes.map(({x,y,w},i)=><g key={i}>
      <rect x={x-w/2} y={y-9} width={w} height={18} rx="5" fill="#f1ebff"/>
      <text x={x} y={y+4} textAnchor="middle" fill="#442285" fontWeight="600">{branches[i].label}</text>
    </g>)}
  </svg>;
}
