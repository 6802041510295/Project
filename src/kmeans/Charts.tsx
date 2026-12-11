import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { colors, coords, format } from './math';
import type { Point, Position } from './math';

function axis(values: number[]) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, 1);
  const target = span / 5;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = ([1, 2, 5, 10].find(value => value * magnitude >= target) ?? 10) * magnitude;
  const start = Math.floor((low - span * .08) / step);
  const end = Math.ceil((high + span * .08) / step);
  return { min: start * step, max: end * step, ticks: Array.from({ length: end - start + 1 }, (_, i) => (start + i) * step) };
}

type PlotLabel = Position & { text: string; color: string; centroid?: boolean };
type LabelBounds = { left: number; right: number; top: number; bottom: number };

function positionLabels(markers: Position[], labels: PlotLabel[]) {
  const occupied: LabelBounds[] = markers.map(({ x, y }) => ({
    left: x - 11, right: x + 11, top: y - 11, bottom: y + 11,
  }));
  return labels.map(label => {
    // Allow space for the text outline and font variations in SVG text.
    const width = Math.max(9, Array.from(label.text).length * 7);
    const offsets = label.centroid ? [[0, -16], [0, -29], [0, -44], [0, -59], [0, -74], [0, -89]]
      : [[-width / 2, -14], [-width - 13, -4], [13, -4], [-width / 2, 25], [13, 18], [-width - 13, 18]];
    const choices = offsets.map(([dx, dy]) => {
      const x = label.x + dx;
      const y = label.y + dy;
      const left = label.centroid ? x - width / 2 : x;
      return { x, y, box: { left: left - 2, right: left + width + 2, top: y - 12, bottom: y + 4 } };
    });
    const fit = choices.find(({ box }) => box.left >= 4 && box.right <= 498 && box.top >= 4 && box.bottom <= 300
      && occupied.every(other => box.right <= other.left || other.right <= box.left
        || box.bottom <= other.top || other.bottom <= box.top)) ?? choices[0];
    occupied.push(fit.box);
    return { ...label, x: fit.x, y: fit.y, markerY: label.y };
  });
}

type Move = (index: number, coordinate: Position) => void;
type Drag = { pointer: number; startX: number; startY: number; index: number; kind: 'point' | 'center'; offset: Position; moved: boolean };
type Placement = { position?: Position; onPick?: (position: Position, unitsPerPixel: number) => void };

type ScatterProps = {
  label: string;
  points: Point[];
  centers?: Position[];
  previous?: Position[];
  groups?: number[];
  palette?: readonly string[];
  selected?: number;
  onSelect?: (index: number) => void;
  showDistances?: boolean;
  connectMembers?: boolean;
  bounds?: Position[];
  pointLabels?: boolean;
  onMovePoint?: Move;
  onMoveCenter?: Move;
  onDragStart?: () => void;
  focusCenter?: number;
  geometry?: { center: number; legs: boolean; diagonal: boolean };
  focusGroup?: number;
  labelSelection?: boolean;
  centroidLabels?: readonly string[];
  placement?: Placement;
};

export function Scatter({ label, points, centers = [], previous = [], groups, palette = colors, selected, onSelect, showDistances, connectMembers, bounds = centers, pointLabels = true, onMovePoint, onMoveCenter, onDragStart, focusCenter, geometry, focusGroup, labelSelection, centroidLabels, placement }: ScatterProps) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [draft, setDraft] = useState<Pick<Drag, 'kind' | 'index'> & Position>();
  const displayPoints = points.map((point, i) => draft?.kind === 'point' && draft.index === i ? { ...point, x: draft.x, y: draft.y } : point);
  const displayCenters = centers.map((center, i) => draft?.kind === 'center' && draft.index === i ? draft : center);
  const picked = selected === undefined ? undefined : displayPoints[selected];
  const positions = [...points, ...bounds];
  const x = axis(positions.map(point => point.x));
  const y = axis(positions.map(point => point.y));
  const scale = Math.min(404 / (x.max - x.min), 238 / (y.max - y.min));
  const width = (x.max - x.min) * scale;
  const height = (y.max - y.min) * scale;
  const left = 65 + (404 - width) / 2;
  const top = 31 + (238 - height) / 2;
  const right = left + width;
  const bottom = top + height;
  const sx = (value: number) => left + (value - x.min) * scale;
  const sy = (value: number) => bottom - (value - y.min) * scale;
  const labels = centroidLabels ? positionLabels(
    [...displayPoints, ...displayCenters].map(point => ({ x: sx(point.x), y: sy(point.y) })),
    [
      ...displayCenters.map((center, i) => ({
        x: sx(center.x), y: sy(center.y), text: centroidLabels[i], color: palette[i], centroid: true,
      })),
      ...(pointLabels ? displayPoints.map(point => ({ x: sx(point.x), y: sy(point.y), text: point.id, color: '#30265f' })) : []),
    ],
  ) : [];
  const traced = geometry && picked ? displayCenters[geometry.center] : undefined;
  const triangle = traced && picked ? {
    px: sx(picked.x), py: sy(picked.y), cx: sx(traced.x), cy: sy(traced.y),
    dx: Math.abs(traced.x - picked.x), dy: Math.abs(traced.y - picked.y),
  } : undefined;
  function startDrag(event: PointerEvent<SVGGElement>, kind: Drag['kind'], index: number) {
    if (event.button !== 0 || drag.current || !svg.current) return;
    const transform = svg.current.getScreenCTM();
    if (!transform) return;
    const start = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const target = kind === 'point' ? points[index] : centers[index];
    const offset = { x: start.x - sx(target.x), y: start.y - sy(target.y) };
    event.preventDefault();
    event.currentTarget.focus();
    svg.current.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, kind, index, offset, moved: false };
    if (kind === 'point') onSelect?.(index);
    onDragStart?.();
  }

  function pointerPosition(event: Pick<MouseEvent, 'clientX' | 'clientY'>, offset: Position) {
    const transform = svg.current?.getScreenCTM();
    if (!transform) return;
    const coordinate = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const clamp = (value: number, axis: { min: number; max: number }) =>
      Math.round(Math.max(axis.min, Math.min(axis.max, value)) * 100) / 100;
    return {
      position: { x: clamp(x.min + (coordinate.x - offset.x - left) / scale, x), y: clamp(y.min + (bottom - coordinate.y + offset.y) / scale, y) },
      unitsPerPixel: 1 / (scale * Math.hypot(transform.a, transform.b)),
    };
  }

  function moveDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    if (!active.moved && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 4) return;
    active.moved = true;
    const position = pointerPosition(event, active.offset);
    if (position) setDraft({ kind: active.kind, index: active.index, ...position.position });
  }

  function endDrag(event: PointerEvent<SVGSVGElement>, commit: boolean) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    drag.current = null;
    setDraft(undefined);
    const position = active.moved && commit ? pointerPosition(event, active.offset) : undefined;
    if (position) (active.kind === 'point' ? onMovePoint : onMoveCenter)?.(active.index, position.position);
  }

  function nudge(event: KeyboardEvent<SVGGElement>, point: Position, index: number, move: Move | undefined) {
    const deltas: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const delta = deltas[event.key];
    if (!move || !delta) return false;
    event.preventDefault();
    const amount = event.shiftKey ? 1 : .25;
    move(index, { x: point.x + delta[0] * amount, y: point.y + delta[1] * amount });
    return true;
  }

  return <svg ref={svg} className={`km-scatter ${draft ? 'km-dragging' : ''}`} viewBox="0 0 502 305" role={onSelect || onMoveCenter || placement?.onPick ? 'group' : 'img'} aria-labelledby={id}
    onPointerMove={moveDrag} onPointerUp={event => endDrag(event, true)} onPointerCancel={event => endDrag(event, false)}
    onLostPointerCapture={event => endDrag(event, false)}>
    <title id={id}>{label}</title>
    {x.ticks.map(tick => <g key={tick} className="km-gridline">
      <path d={`M${sx(tick)},${top} V${bottom}`}/>
      <text x={sx(tick)} y={bottom + 16} textAnchor="middle">{format(tick)}</text>
    </g>)}
    {y.ticks.map(tick => <g key={tick} className="km-gridline">
      <path d={`M${left},${sy(tick)} H${right}`}/>
      <text x={left - 8} y={sy(tick) + 4} textAnchor="end">{format(tick)}</text>
    </g>)}
    <path className="km-axis-line" d={`M${left},${top} V${bottom} H${right}`}/>
    <text x={right + 13} y={bottom + 4}>x</text><text x={left} y={top - 9}>y</text>
    <defs>{centers.map((_, i) => <marker key={i} id={`${id}-move-${i}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse">
      <path d="M0 0 6 3 0 6z" fill={palette[i]}/>
    </marker>)}</defs>
    {picked && labelSelection && <g className="km-selected-coordinates" aria-hidden="true">
      <text x={sx(picked.x)} y={bottom + 30} textAnchor="middle">X = {format(picked.x)}</text>
      <text x={left - 27} y={sy(picked.y) + 4} textAnchor="end">Y = {format(picked.y)}</text>
    </g>}
    {connectMembers && groups && displayPoints.map((point, i) => {
      const group = groups[i];
      const center = displayCenters[group];
      return <line key={point.id} x1={sx(point.x)} y1={sy(point.y)} x2={sx(center.x)} y2={sy(center.y)}
        stroke={palette[group]} strokeWidth={selected === i ? 3 : 2} opacity={selected === i ? .95 : .5}
        pointerEvents="none" aria-hidden="true"/>;
    })}
    {picked && showDistances && displayCenters.map((center, i) => {
      const emphasized = labelSelection && i === focusCenter;
      return <line key={i} x1={sx(picked.x)} y1={sy(picked.y)} x2={sx(center.x)} y2={sy(center.y)}
        stroke={palette[i]} strokeWidth={emphasized ? '3' : '1.8'} strokeDasharray={emphasized ? undefined : '5 4'}
        opacity={focusCenter !== undefined && i !== focusCenter ? (labelSelection ? '.54' : '.23') : '.9'}/>;
    })}
    {triangle && geometry && <g className="km-triangle" aria-hidden="true">
      {geometry.legs && <>
        {triangle.dx > 0 && triangle.dy > 0 && <>
          <path className="km-triangle-fill" d={`M${triangle.px} ${triangle.py} H${triangle.cx} V${triangle.cy} Z`}/>
          <rect x={Math.min(triangle.cx, triangle.cx + Math.sign(triangle.px - triangle.cx) * Math.min(8, triangle.dx * scale / 3))}
            y={Math.min(triangle.py, triangle.py + Math.sign(triangle.cy - triangle.py) * Math.min(8, triangle.dy * scale / 3))}
            width={Math.min(8, triangle.dx * scale / 3)} height={Math.min(8, triangle.dy * scale / 3)} fill="none" stroke="#544c6b"/>
        </>}
        {triangle.dx > 0 && <>
          <line className="km-leg-x" x1={triangle.px} y1={triangle.py} x2={triangle.cx} y2={triangle.py}/>
          <text className="km-point-label km-leg-label-x" x={(triangle.px + triangle.cx) / 2}
            y={triangle.py + (triangle.cy <= triangle.py ? 17 : -9)} textAnchor="middle">|Δx| {format(triangle.dx)}</text>
        </>}
        {triangle.dy > 0 && <>
          <line className="km-leg-y" x1={triangle.cx} y1={triangle.py} x2={triangle.cx} y2={triangle.cy}/>
          <text className="km-point-label km-leg-label-y" x={triangle.cx + (triangle.px <= triangle.cx ? 8 : -8)}
            y={(triangle.py + triangle.cy) / 2} textAnchor={triangle.px <= triangle.cx ? 'start' : 'end'}>|Δy| {format(triangle.dy)}</text>
        </>}
      </>}
      {geometry.diagonal && <line className="km-triangle-distance" x1={triangle.px} y1={triangle.py} x2={triangle.cx} y2={triangle.cy}/>}
      <circle className="km-distance-target" cx={triangle.cx} cy={triangle.cy} r="11"/>
    </g>}
    {picked && focusCenter !== undefined && <circle className="km-distance-target" aria-hidden="true"
      cx={sx(displayCenters[focusCenter].x)} cy={sy(displayCenters[focusCenter].y)} r="11"/>}
    {previous.map((center, i) => {
      const dx = sx(centers[i].x) - sx(center.x);
      const dy = sy(centers[i].y) - sy(center.y);
      const length = Math.hypot(dx, dy);
      if (!length) return null;
      const end = Math.max(.55, 1 - 7 / length);
      return <g key={i} stroke={palette[i]} opacity=".8">
        <line x1={sx(center.x)} y1={sy(center.y)} x2={sx(center.x) + dx * end} y2={sy(center.y) + dy * end} strokeWidth="2" strokeDasharray="3 3" markerEnd={`url(#${id}-move-${i})`}/>
        <circle cx={sx(center.x)} cy={sy(center.y)} r="5.5" fill="none" strokeWidth="1.5"/>
      </g>;
    })}
    {labels.filter(label => label.centroid && label.markerY - label.y > 20).map(({ x, y, markerY, text, color }) =>
      <line key={text} x1={x} y1={y + 4} x2={x} y2={markerY - 9} stroke={color} strokeOpacity=".65"
        strokeDasharray="2 2" pointerEvents="none" aria-hidden="true"/>
    )}
    {displayPoints.map((point, i) => {
      const color = groups ? palette[groups[i]] : '#675390';
      const isSelected = selected === i;
      return <g key={point.id} transform={`translate(${sx(point.x)} ${sy(point.y)})`} className={onMovePoint ? 'km-hit km-draggable' : onSelect ? 'km-hit' : undefined}
        role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={onSelect ? `จุด ${point.id} ${coords(point)}` : undefined}
        aria-pressed={onSelect ? isSelected : undefined} onPointerDown={onMovePoint ? event => startDrag(event, 'point', i) : undefined} onClick={onSelect ? () => onSelect(i) : undefined} onKeyDown={onSelect ? event => {
          if (nudge(event, point, i, onMovePoint)) { onSelect(i); return; }
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          onSelect(i);
        } : undefined}>
        <title>{point.id} {coords(point)}</title>
        <circle r="13" fill="transparent"/>
        {(isSelected || (focusGroup !== undefined && groups?.[i] === focusGroup)) && <circle r="10.5" stroke={color} strokeWidth="1.6" fill="white"/>}
        <circle r="6.1" fill={color} stroke="white" strokeWidth="1.3"/>
        {pointLabels && !centroidLabels && <text x="-9" y="-9" className="km-point-label">{point.id}</text>}
      </g>;
    })}
    {displayCenters.map((center, i) => {
      const overlap = displayPoints.some(point => point.x === center.x && point.y === center.y);
      const duplicates = centers.slice(0, i).filter(other => other.x === centers[i].x && other.y === centers[i].y).length;
      const labelY = -9 - 17 * duplicates;
      return <g className={`km-centroid ${onMoveCenter ? 'km-draggable' : ''}`} key={i} style={{ transform: `translate(${sx(center.x)}px,${sy(center.y)}px)` }} pointerEvents="none"
        role={onMoveCenter ? 'button' : undefined} tabIndex={onMoveCenter ? 0 : undefined}
        aria-label={onMoveCenter ? `ย้าย Centroid C${i + 1} ${coords(center)}` : undefined}
        onPointerDown={onMoveCenter ? event => startDrag(event, 'center', i) : undefined}
        onKeyDown={onMoveCenter ? event => nudge(event, center, i, onMoveCenter) : undefined}>
        <title>{centroidLabels?.[i] ?? `C${i + 1}`} {coords(center)}</title>
        <circle r="8" fill="#fff" opacity=".79" pointerEvents={onMoveCenter && !overlap ? 'all' : 'none'}/>
        <path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke={palette[i]} strokeWidth="2.8" strokeLinecap="round"/>
        {onMoveCenter && <rect className="km-centroid-handle" x="6" y={labelY - 13} width="25" height="17" rx="4" pointerEvents="all" fill="#f3edff" stroke={palette[i]} strokeOpacity=".45"/>}
        {!centroidLabels && <text x={onMoveCenter ? '11' : '8'} y={labelY} className="km-point-label">C{i + 1}</text>}
      </g>;
    })}
    {centroidLabels && <g className="km-guide-labels" pointerEvents="none" aria-hidden="true">
      {labels.map(({ x, y, text, color, centroid }) => <text key={text} x={x} y={y}
        textAnchor={centroid ? 'middle' : undefined} className="km-point-label" style={{ fill: color }}>{text}</text>)}
    </g>}
    {placement?.onPick && <rect className="km-placement-surface" x={left} y={top} width={width} height={height}
      fill="transparent" aria-hidden="true" onClick={event => {
        const pick = pointerPosition(event, { x: 0, y: 0 });
        if (pick) placement.onPick?.(pick.position, pick.unitsPerPixel);
      }}/>}
    {placement?.position && <g className="km-placement-marker" transform={`translate(${sx(placement.position.x)} ${sy(placement.position.y)})`}
      aria-hidden="true" pointerEvents="none">
      <circle r="8" fill="#fff" fillOpacity=".9"/>
      <path d="M-12 0H12M0 -12V12"/>
      <circle r="8" fill="none"/>
    </g>}
  </svg>;
}
