import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { GitFork } from 'lucide-react';
import { choices, classLabel, featureLabels, features, featureValues, purchases } from './math';
import type { Choice, DecisionNode, Feature, Inputs, TrainingRow } from './math';
import './decisionTree.css';

export function DataTable({ caption, headers, rows }: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly ReactNode[])[];
}) {
  return <div className="dt-table-wrap">
    <table className="dt-table">
      <caption>{caption}</caption>
      <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{rows.map(([label, ...cells], i) => <tr key={i}>
        <th scope="row">{label}</th>
        {cells.map((value, j) => <td key={j}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export function TrainingTable({ rows = purchases, caption = 'ชุดข้อมูลฝึกฝนการตัดสินใจซื้อสินค้า', columns = features, onEdit, assignment }: {
  rows?: readonly TrainingRow[];
  caption?: string;
  columns?: readonly Feature[];
  onEdit?: (id: number, change: Partial<Omit<TrainingRow, 'id'>>) => void;
  assignment?: (row: TrainingRow) => ReactNode;
}) {
  if (!rows.length) return <p className="dt-muted">{caption} · ไม่มีลูกค้าในกลุ่มนี้</p>;
  return <DataTable caption={caption} headers={['ลูกค้า', ...columns.map(feature => featureLabels[feature]), 'ซื้อสินค้า?', ...(assignment ? ['แยกคำตอบ'] : [])]}
    rows={rows.map(row => [row.id, ...columns.map(feature => onEdit ? <select value={row[feature]} aria-label={`${featureLabels[feature]} ลูกค้า ${row.id}`}
      onChange={event => onEdit(row.id, { [feature]: Number(event.target.value) as Choice })}>
      {choices.map(value => <option key={value} value={value}>{featureValues[feature][value]}</option>)}
    </select> : featureValues[feature][row[feature]]), onEdit ? <select value={Number(row.buys)} aria-label={`การซื้อ ลูกค้า ${row.id}`}
      onChange={event => onEdit(row.id, { buys: event.target.value === '1' })}>
      <option value="1">ซื้อ</option><option value="0">ไม่ซื้อ</option>
    </select> : <span className={row.buys ? 'dt-class-yes' : 'dt-class-no'}>{classLabel(row.buys)}</span>, ...(assignment ? [assignment(row)] : [])])}/>;
}

export type DiagramNode = { label: string } & (
  { kind: 'split'; branches: readonly { label: string; node: DiagramNode }[] }
  | { kind: 'leaf'; outcome: boolean }
  | { kind: 'pending' }
);

export function purchaseDiagram(node: DecisionNode): DiagramNode {
  if (node.kind === 'leaf') return { label: classLabel(node.buys), kind: 'leaf', outcome: node.buys };
  const feature = node.feature;
  return {
    label: featureLabels[feature], kind: 'split',
    branches: node.branches.map(({ value, node: child }) => ({
      label: featureValues[feature][value],
      node: purchaseDiagram(child),
    })),
  };
}

export function purchasePath(tree: DecisionNode, input: Inputs) {
  let node = tree;
  let path = '';
  while (node.kind === 'split') {
    const choice = input[node.feature];
    path += choice;
    node = node.branches[choice].node;
  }
  return path;
}

export function diagramAt(root: DiagramNode, path: string) {
  let node = root;
  for (const choice of path) {
    if (node.kind !== 'split') break;
    node = node.branches[Number(choice)].node;
  }
  return node;
}

type Tile = { path: string; node: DiagramNode; x: number; y: number };
type Edge = { to: Tile; from: Tile; label: string };

function treeLayout(root: DiagramNode) {
  const tiles: Tile[] = [];
  const edges: Edge[] = [];
  let cursor = 0;
  function place(node: DiagramNode, path = ''): Tile {
    const tile = { path, node, x: 0, y: 30 + path.length * 85 };
    tiles.push(tile);
    if (node.kind === 'split') {
      const children = node.branches.map((branch, i) => {
        const to = place(branch.node, path + i);
        edges.push({ to, from: tile, label: branch.label });
        return to.x;
      });
      tile.x = (children[0] + children[children.length - 1]) / 2;
    } else {
      tile.x = 54 + 108 * cursor++;
    }
    return tile;
  }
  place(root);
  return { tiles, edges, width: cursor * 108, height: Math.max(...tiles.map(tile => tile.y)) + 31 };
}

export type TreePart = 'root' | 'split' | 'branch' | 'leaf';

export function TreeDiagram({ node, caption, activePath, focusPath, onNode, onBranch, highlight, leavesOnly, onPart }: {
  node: DiagramNode; caption: string; activePath?: string; focusPath?: string;
  onNode?: (path: string) => void; onBranch?: (index: number) => void;
  leavesOnly?: boolean;
  highlight?: TreePart;
  onPart?: (part: TreePart) => void;
}) {
  const { tiles, edges, width, height } = treeLayout(node);
  const x = (point: number) => `${point / width * 100}%`;
  const scroller = useRef<HTMLDivElement>(null);
  const visiblePath = focusPath ?? activePath;
  useEffect(() => {
    const view = scroller.current;
    const tile = view?.querySelector<HTMLElement>('[data-current]');
    if (!view || !tile || view.scrollWidth <= view.clientWidth) return;
    const viewBox = view.getBoundingClientRect();
    const tileBox = tile.getBoundingClientRect();
    if (tileBox.left >= viewBox.left + 8 && tileBox.right <= viewBox.right - 8) return;
    view.scrollTo({ left: view.scrollLeft + tileBox.left - viewBox.left + (tileBox.width - viewBox.width) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [visiblePath, width]);
  return <figure className="dt-tree">
    <figcaption><GitFork size={17} aria-hidden="true"/>{caption}</figcaption>
    <div className="dt-tree-scroll" ref={scroller} tabIndex={width >= 432 ? 0 : undefined}>
      <div className="dt-tree-canvas" style={{ width: width * 1.43, minWidth: width, height }}>
        <svg className="dt-tree-lines" width="100%" height="100%" aria-hidden="true">
          {edges.map(({ to, from }) => <line key={to.path} x1={x(from.x)} y1={from.y} x2={x(to.x)} y2={to.y}
            data-active={highlight === 'branch' || activePath?.startsWith(to.path) || undefined}/>) }
        </svg>
        {tiles.map(({ path, node: tile, x: point, y }) => {
          const role = tile.kind === 'split' && !path ? 'root' : tile.kind;
          const props = {
            className: 'dt-node', style: { left: x(point), top: y }, 'data-kind': role,
            'data-outcome': tile.kind === 'leaf' ? tile.outcome : undefined,
            'data-active': highlight === role || activePath?.startsWith(path) || undefined,
            'data-focus': focusPath === path || undefined,
            'data-current': visiblePath === path || undefined,
          };
          return (onNode && (!leavesOnly || tile.kind === 'leaf')) || (onPart && role !== 'pending') ? <button key={path} type="button" {...props} aria-label={`${tile.label}${!path ? ' · โหนดราก' : ''}`}
            aria-pressed={focusPath === path || highlight === role} onClick={() => { onNode?.(path); if (role !== 'pending') onPart?.(role); }}>{tile.label}</button> : <span key={path} {...props}>{tile.label}</span>;
        })}
        {edges.map(({ label, to, from }) => {
          const props = { className: 'dt-branch-label', style: { left: x((to.x + from.x) / 2), top: (to.y + from.y) / 2 - 9 },
            'data-active': highlight === 'branch' || activePath?.startsWith(to.path) || undefined };
          return (onBranch && focusPath === from.path) || onPart ? <button key={to.path} type="button" {...props}
            onClick={() => { onBranch?.(Number(to.path.at(-1))); onPart?.('branch'); }}>{label}</button> : <span key={to.path} {...props}>{label}</span>;
        })}
      </div>
    </div>
  </figure>;
}

export const attendanceDiagram: DiagramNode = {
  label: 'การเข้าเรียน', kind: 'split', branches: [
    { label: 'ไม่สม่ำเสมอ', node: { label: 'ไม่ผ่าน', kind: 'leaf', outcome: false } },
    { label: 'สม่ำเสมอ', node: {
      label: 'การส่งงาน', kind: 'split', branches: [
        { label: 'ครบ', node: { label: 'ผ่าน', kind: 'leaf', outcome: true } },
        { label: 'ไม่ครบ', node: { label: 'ไม่ผ่าน', kind: 'leaf', outcome: false } },
      ],
    } },
  ],
};
