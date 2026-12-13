import { Dendrogram } from '../clustering/Dendrogram';

function Table({ caption, headers, rows }: { caption: string; headers: string[]; rows: (number | string)[][] }) {
  return <div className="assessment-table"><table>
    <caption>{caption}</caption>
    <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
    <tbody>{rows.map(([label, ...values]) => <tr key={label}>
      <th scope="row">{label}</th>{values.map((value, i) => <td key={i}>{value}</td>)}
    </tr>)}</tbody>
  </table></div>;
}

export function AgglomerativeContext({ number }: { number: number }) {
  let content;
  if (number === 3) content = <Table caption="ตารางระยะทาง" headers={['ข้อมูล', 'A', 'B', 'C']} rows={[
    ['A', 0, 4, 7], ['B', '?', 0, 3], ['C', 7, 3, 0],
  ]}/>;
  if (number >= 4 && number <= 6) content = <>
    <p>กลุ่มที่ 1 ประกอบด้วย A และ B · กลุ่มที่ 2 ประกอบด้วย C และ D</p>
    <Table caption="ระยะห่างระหว่างสมาชิกข้ามกลุ่ม" headers={['คู่ข้อมูล', 'ระยะทาง']} rows={[
      ['A กับ C', 4], ['A กับ D', 8], ['B กับ C', 2], ['B กับ D', 6],
    ]}/>
  </>;
  if (number === 9 || number === 10) content = <Table caption="ตารางระยะทาง" headers={['ข้อมูล', 'A', 'B', 'C', 'D']} rows={[
    ['A', 0, 5, 8, 7], ['B', 5, 0, 3, 4], ['C', 8, 3, 0, 6], ['D', 7, 4, 6, 0],
  ]}/>;
  if (number === 12) content = <Table caption="ผลการรวมกลุ่มแต่ละรอบ" headers={['รอบที่', 'กลุ่มที่นำมารวมกัน', 'ระยะทาง']} rows={[
    [1, 'A กับ B', 2], [2, 'C กับ D', 4], [3, 'AB กับ CD', 7],
  ]}/>;
  if (number === 14) content = <Dendrogram labels={['A', 'B', 'C', 'D', 'E']} max={9} cut={7} showTicks merges={[
    { left: [0], right: [1], height: 2 }, { left: [2], right: [3], height: 3 },
    { left: [2, 3], right: [4], height: 6 }, { left: [0, 1], right: [2, 3, 4], height: 9 },
  ]}/>;
  return content ? <div className="assessment-context">{content}</div> : null;
}

const chartHeights = [[2, 4, 6], [4, 2, 7], [2, 4, 7], [2, 3, 7]];
export function DendrogramChoice({ index }: { index: number }) {
  const [ab, cd, final] = chartHeights[index];
  return <Dendrogram labels={['A', 'B', 'C', 'D']} max={7} showTicks merges={[
    { left: [0], right: [1], height: ab }, { left: [2], right: [3], height: cd },
    { left: [0, 1], right: [2, 3], height: final },
  ]}/>;
}
