import type { Point } from './math';

export type Dataset = {
  id: string; label: string; subject: string; task: string;
  xLabel: string; yLabel: string; points: Point[];
  seedIndices: number[]; defaultK: number;
};

function points(rows: [number, number][]): Point[] {
  return rows.map(([x,y],i) => ({id:String.fromCharCode(65+i),x,y}));
}

export const datasets: Dataset[] = [
  {
    id:'shop', label:'ร้านขนม', subject:'ลูกค้า',
    task:'ใช้ยอดซื้อสะสม 1 เดือนของลูกค้าแต่ละคน แบ่งกลุ่มเพื่อออกแบบชุดขนมคู่เครื่องดื่ม ลองเริ่มจากจุด B',
    xLabel:'ขนม (ชิ้น)', yLabel:'เครื่องดื่ม (ขวด)',
    points:points([[2,2],[3,4],[7,8],[8,10]]), seedIndices:[0,2], defaultK:2,
  },
  {
    id:'mall', label:'สมาชิกห้าง', subject:'สมาชิก',
    task:'ใช้ข้อมูลจากใบวิเคราะห์เนื้อหา K-Means เปรียบเทียบอายุ ณ วันสิ้นรอบกับยอดซื้อ 12 เดือนเพื่อเลือกโปรโมชัน ลองติดตามสมาชิก C ว่าย้ายกลุ่มในรอบใด',
    xLabel:'(อายุเป็นปี − 18) ÷ 2', yLabel:'ยอดซื้อเป็นบาท ÷ 500',
    points:points([[20,1000],[22,1000],[24,1500],[30,2000],[34,3000],[36,3000]]).map(p=>({...p,x:(p.x-18)/2,y:p.y/500})),
    seedIndices:[0,2], defaultK:2,
  },
  {
    id:'library', label:'ห้องสมุด', subject:'ผู้อ่าน',
    task:'ใช้ประวัติยืมหนังสือในหนึ่งภาคเรียน จัดกลุ่มผู้อ่านเพื่อแนะนำหนังสือ ลองเปรียบเทียบกลุ่มที่ยืมนิยายมากกับกลุ่มที่ยืมหนังสือความรู้มาก',
    xLabel:'นิยาย (เล่ม)', yLabel:'หนังสือความรู้ (เล่ม)',
    points:points([[1,8],[2,9],[3,7],[5,5],[6,4],[4,4],[8,1],[9,2],[7,2]]), seedIndices:[0,3,6], defaultK:3,
  },
  {
    id:'delivery', label:'จุดส่งพัสดุ', subject:'จุดส่ง',
    task:'ใช้ตำแหน่งจุดส่งพัสดุบนแผนที่จำลอง วัดจากมุมซ้ายล่างเพื่อแบ่งพื้นที่ให้ทีมส่งของ 4 ทีม ระยะที่คำนวณเป็นเส้นตรง ยังไม่รวมเส้นทางถนน',
    xLabel:'ไปทางตะวันออก (กม.)', yLabel:'ไปทางเหนือ (กม.)',
    points:points([[1,2],[2,4],[3,3],[3,11],[4,13],[5,12],[8,6],[9,7],[10,5],[11,15],[12,17],[13,16]]), seedIndices:[0,3,6,9], defaultK:4,
  },
];
