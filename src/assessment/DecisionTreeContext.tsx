import { DataTable, TreeDiagram, attendanceDiagram, purchaseDiagram } from '../decisionTree/Visuals';
import { purchaseTree } from '../decisionTree/math';

export const decisionTreeContextQuestions = [2, 4, 5, 6, 8, 9];

export function DecisionTreeContext({ index }: { index: number }) {
  switch (index) {
    case 2:
      return <TreeDiagram node={purchaseDiagram(purchaseTree)} caption="ต้นไม้ตัดสินใจซื้อสินค้า"/>
    case 4:
      return <DataTable caption="ชุดข้อมูลฝึกฝนในโจทย์ 8 รายการ" headers={['ราคา', 'ซื้อ', 'ไม่ซื้อ']}
        rows={[[ 'ถูก', 4, 0 ], [ 'แพง', 2, 2 ]]}/>;
    case 5:
      return <DataTable caption="ผลการแบ่งข้อมูล 10 รายการ" headers={['แอตทริบิวต์และกลุ่ม', 'จำนวนข้อมูล', 'Entropy']}
        rows={[[ 'A · กลุ่ม 1', 4, '0.0000' ], [ 'A · กลุ่ม 2', 6, '0.9183' ], [ 'B · กลุ่ม 1', 5, '0.7219' ], [ 'B · กลุ่ม 2', 5, '0.7219' ]]}/>;
    case 6:
      return <DataTable caption="Weighted Entropy หลังแบ่ง" headers={['แอตทริบิวต์', 'Weighted Entropy']}
        rows={[[ 'ราคา', '0.6000' ], [ 'โปรโมชัน', '0.7500' ], [ 'ความจำเป็น', '0.4500' ]]}/>;
    case 8:
      return <DataTable caption="ผลการแบ่งตามราคา" headers={['ราคา', 'ซื้อ', 'ไม่ซื้อ']}
        rows={[[ 'ถูก', 4, 2 ], [ 'แพง', 0, 4 ]]}/>;
    case 9:
      return <TreeDiagram node={attendanceDiagram} caption="ต้นไม้จำแนกผลการเรียน"/>
    default: return null;
  }
}
