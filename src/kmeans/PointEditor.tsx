import type { Dataset } from './practiceData';
import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Point, Position } from './math';

export const pointLimit = 30;
export const customerCountLimit = 1_000_000;

export function PointEditor({ dataset, points, onSave, onPick, onCancelPick }: {
  dataset: Dataset;
  points: Point[];
  onSave: (index: number, position: Position) => void;
  onPick: (index: number) => void;
  onCancelPick: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<[string, string] | null>(null);
  const [message, setMessage] = useState('');
  const adding = index === points.length;
  const point = points[index];
  const values: [string, string] = draft ?? (point ? [String(point.x), String(point.y)] : ['', '']);

  function select(index: number) {
    setIndex(index);
    setDraft(null);
    setMessage('');
    onCancelPick();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [x, y] = values.map(Number);
    if (values.some(value => !value.trim()) || ![x, y].every(value => Number.isInteger(value) && value >= 0 && value <= customerCountLimit)) {
      setMessage('ใส่ค่า X และ Yเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000');
      return;
    }
    onSave(index, { x, y });
    setDraft(null);
    setMessage(adding ? 'เพิ่มจุดแล้ว การทดลองเริ่มใหม่ด้วยข้อมูลชุดนี้' : 'อัปเดตพิกัดแล้ว การทดลองเริ่มใหม่ด้วยข้อมูลชุดนี้');
  }

  return <details className="km-editor" onToggle={event => {
    if (!event.currentTarget.open) onCancelPick();
  }}>
    <summary>แก้ไขหรือเพิ่มจุดข้อมูล</summary>
    <div className="km-controls">
      <label>จุดที่จะเปลี่ยน<select value={index} onChange={event => select(Number(event.target.value))}>
        {points.map((p, i) => <option key={p.id} value={i}>{p.id}</option>)}
        {points.length < pointLimit && <option value={points.length}>เพิ่มจุดใหม่</option>}
      </select></label>
      <button className="button primary" type="button" onClick={() => {
        setDraft(null);
        setMessage('');
        onPick(index);
      }}>เลือกตำแหน่งบนกราฟ</button>
    </div>
    <details className="km-coordinate-entry">
      <summary>กรอกพิกัดด้วยตัวเลข</summary>
      <form onSubmit={save} className="km-controls">
        <label>X · {dataset.xLabel}<input type="number" min={0} max={customerCountLimit} step={1} value={values[0]} onChange={event => setDraft([event.target.value, values[1]])}/></label>
        <label>Y · {dataset.yLabel}<input type="number" min={0} max={customerCountLimit} step={1} value={values[1]} onChange={event => setDraft([values[0], event.target.value])}/></label>
        <button className="button secondary" type="submit">{adding ? 'เพิ่มจุด' : 'บันทึกพิกัด'}</button>
      </form>
    </details>
    {message && <p className="km-small" role="status">{message}</p>}
    {points.length === pointLimit && <p className="km-small">ชุดข้อมูลทดลองมีครบ {pointLimit} จุดแล้ว</p>}
  </details>;
}
