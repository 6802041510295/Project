import { Link } from 'react-router-dom';
import { kmeansPath } from '../model';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight, CalendarClock, CircleDollarSign, CreditCard, Database, Film, GitFork, Layers3, ListRestart,
  MessageSquareText, PackageCheck, Play, Search, ShoppingBag, Store, Truck, UserRound, Users,
} from 'lucide-react';
import './clustering.css';

type VisualProps = { playing: boolean };

type Item = { label: string; group: number; detail?: string };

function GroupingBoard({ playing, groups, items, icon: Icon }: VisualProps & {
  groups: string[];
  items: Item[];
  icon: typeof UserRound;
}) {
  return <div className="cl-grouping-board" data-playing={playing}>
    <div className="cl-intake">
      <span>ข้อมูลก่อนจัดกลุ่ม</span>
      <div className="cl-tokens">
        {items.map(({ label, detail }) => <span key={label} className="cl-token">
          <Icon size={17} aria-hidden="true"/>
          <span>{label}{detail && <small>{detail}</small>}</span>
        </span>)}
      </div>
    </div>
    <ArrowRight className="cl-board-arrow" size={22} aria-hidden="true"/>
    <div className="cl-bins" aria-label="กลุ่มที่พบ">
      {groups.map((group, index) => <div className="cl-bin" key={group} data-tone={index}>
        <strong><span>{index + 1}</span>{group}</strong>
        <div className="cl-tokens">
          {items.filter(item => item.group === index).map(({ label }, order) =>
            <span key={label} className="cl-token" style={{ '--item-delay': `${120 * (index + order)}ms` } as CSSProperties}>
              <Icon size={17} aria-hidden="true"/>{label}
            </span>)}
        </div>
      </div>)}
    </div>
  </div>;
}

const customers = [
  { label: 'ลูกค้า A', group: 0, detail: '3 วันก่อน · 12 ครั้ง · ฿8,400' },
  { label: 'ลูกค้า B', group: 2, detail: '95 วันก่อน · 10 ครั้ง · ฿6,200' },
  { label: 'ลูกค้า C', group: 1, detail: '7 วันก่อน · 2 ครั้ง · ฿7,900' },
  { label: 'ลูกค้า D', group: 1, detail: '10 วันก่อน · 1 ครั้ง · ฿8,200' },
  { label: 'ลูกค้า E', group: 0, detail: '5 วันก่อน · 11 ครั้ง · ฿9,100' },
  { label: 'ลูกค้า F', group: 2, detail: '100 วันก่อน · 9 ครั้ง · ฿5,800' },
];

const rfm = [
  { code: 'R', name: 'Recency', meaning: 'ซื้อครั้งล่าสุดเมื่อไหร่', icon: CalendarClock },
  { code: 'F', name: 'Frequency', meaning: 'ซื้อบ่อยแค่ไหน', icon: ListRestart },
  { code: 'M', name: 'Monetary', meaning: 'ยอดใช้จ่ายรวม', icon: CircleDollarSign },
];

function CustomerScene({ playing }: VisualProps) {
  return <>
    <GroupingBoard playing={playing} groups={['ซื้อบ่อย · ยอดสูง', 'ซื้อน้อยครั้ง · ยอดสูง', 'เสี่ยงเลิกใช้บริการ']}
      items={customers} icon={UserRound}/>
    <dl className="cl-rfm" aria-label="ข้อมูลพฤติกรรมลูกค้า RFM">
      {rfm.map(({ code, name, meaning, icon: Icon }) => <div key={code}>
        <span className="cl-rfm-mark" aria-hidden="true">{code}</span>
        <div><dt>{name}</dt><dd>{meaning}</dd></div><Icon size={21} aria-hidden="true"/>
      </div>)}
    </dl>
  </>;
}

const typicalTransactions = [
  [15, 68], [25, 70], [29, 65], [34, 74], [36, 58], [42, 67],
  [47, 60], [50, 74], [54, 65], [62, 53], [66, 58], [72, 47],
];

function FraudScene({ playing }: VisualProps) {
  return <div className="cl-fraud" data-playing={playing}>
    <div className="cl-scatter" role="img" aria-label={playing ? 'ธุรกรรมปกติเกาะกลุ่ม จุดแดงอยู่ห่างและควรตรวจสอบ' : 'ธุรกรรมตัวอย่างกระจายตามยอดเงินและเวลา'}>
      <span className="cl-axis-y">ยอดเงิน</span>
      <div className="cl-plot">
        {typicalTransactions.map(([x, y]) => <span className="cl-point cl-transaction" key={x}
          style={{ left: x + '%', top: y + '%' }} aria-hidden="true"/>)}
        <span className="cl-point cl-flag" style={{ left: '79%', top: '20%' }} aria-hidden="true"/>
      </div>
      <span className="cl-axis-x">ช่วงเวลาที่ทำรายการ</span>
    </div>
    <div className="cl-transaction-note" role="status">
      {playing ? <Search size={26} aria-hidden="true"/> : <CreditCard size={26} aria-hidden="true"/>}
      <h4>{playing ? 'รายการที่ควรตรวจสอบ' : 'ธุรกรรมบัตรเครดิต'}</h4>
      <p>{playing ? 'ตัวอย่างนี้มียอดเงินและช่วงเวลาต่างจากกลุ่มหลัก' : 'จุดหนึ่งจุดแทนธุรกรรมหนึ่งรายการ'}</p>
    </div>
  </div>;
}

type FlowStep = { label: string; icon: typeof Database; labels: string[] };

function FlowScene({ playing, steps }: VisualProps & { steps: FlowStep[] }) {
  return <ol className="cl-flow" data-playing={playing} aria-label="ลำดับการนำข้อมูลไปใช้">
    {steps.map(({ label, icon: Icon, labels }, index) => <li key={label} style={{ '--stage-delay': `${index * 340}ms` } as CSSProperties}>
      <span className="cl-flow-mark"><Icon size={32} aria-hidden="true"/></span>
      <strong>{label}</strong>
      <div className="cl-flow-labels">{labels.map((item, row) => <span data-tone={index > 0 ? row : undefined} key={item}>{item}</span>)}</div>
      {index < steps.length - 1 && <ArrowRight className="cl-flow-arrow" aria-hidden="true" size={20}/>}
    </li>)}
  </ol>;
}

const stockSteps = [
  { label: 'สินค้าขายดีแต่ละสาขา', icon: Store, labels: ['A, C · อาหารพร้อมทาน', 'B, D · ของใช้แพ็กใหญ่'] },
  { label: 'จัดกลุ่มสาขาที่ขายคล้ายกัน', icon: Layers3, labels: ['A, C · ย่านออฟฟิศ', 'B, D · ย่านหมู่บ้าน'] },
  { label: 'วางแผนสต็อกและขนส่ง', icon: Truck, labels: ['ส่งอาหารพร้อมทาน', 'ส่งของใช้แพ็กใหญ่'] },
];

function StockScene({ playing }: VisualProps) {
  return <FlowScene playing={playing} steps={stockSteps}/>;
}

const films = [
  { label: 'หนังสืบสวน', group: 0 }, { label: 'หนังตลก', group: 1 },
  { label: 'หนังไขคดี', group: 0 }, { label: 'หนังครอบครัว', group: 1 },
];

function RecommendationScene({ playing }: VisualProps) {
  return <>
    <GroupingBoard playing={playing} groups={['สืบสวนและไขคดี', 'ตลกและครอบครัว']} items={films} icon={Film}/>
    {playing && <p className="cl-insight" role="status">สนใจหนังสืบสวน <ArrowRight size={17} aria-hidden="true"/> แนะนำหนังไขคดีจากกลุ่มเดียวกัน</p>}
  </>;
}

const messages = [
  { label: 'พัสดุยังมาไม่ถึง', group: 0 }, { label: 'แอปเข้าไม่ได้', group: 1 },
  { label: 'ส่งของผิดที่', group: 0 }, { label: 'เว็บเปิดไม่ขึ้น', group: 1 },
];

function ComplaintScene({ playing }: VisualProps) {
  return <GroupingBoard playing={playing} groups={['ปัญหาการจัดส่ง', 'ปัญหาระบบล่ม']}
    items={messages} icon={MessageSquareText}/>;
}

const prepSteps = [
  { label: 'ข้อมูลลูกค้ารวม', icon: Database, labels: ['ประวัติซื้อสินค้า'] },
  { label: 'จัดลูกค้าเป็น 3 กลุ่ม', icon: Layers3, labels: ['กลุ่ม 1', 'กลุ่ม 2', 'กลุ่ม 3'] },
  { label: 'สร้าง Decision Tree แยกกลุ่ม', icon: GitFork, labels: ['ต้นที่ 1', 'ต้นที่ 2', 'ต้นที่ 3'] },
];

function PreparationScene({ playing }: VisualProps) {
  return <FlowScene playing={playing} steps={prepSteps}/>;
}

const cases = [
  {
    id: 'customer', title: 'แบ่งกลุ่มลูกค้า', english: 'Customer Segmentation', icon: Users,
    description: 'ใช้พฤติกรรมการซื้อแบ่งกลุ่มลูกค้า เพื่อวางแผนโปรโมชันให้ตรงกับแต่ละกลุ่ม',
    more: 'ลูกค้าที่เคยซื้อบ่อยแต่หายไปนานเป็นตัวอย่างกลุ่มเสี่ยงเลิกใช้บริการ ธุรกิจอาจใช้ข้อมูลนี้วางแคมเปญชวนลูกค้ากลับมา',
    action: 'ดูการแบ่งกลุ่มลูกค้า', Scene: CustomerScene,
  },
  {
    id: 'fraud', title: 'ค้นหาความผิดปกติ', english: 'Fraud & Anomaly Detection', icon: CreditCard,
    description: 'รายการที่อยู่ห่างจากกลุ่มพฤติกรรมปกติเป็นสัญญาณให้ตรวจสอบเพิ่มเติม',
    more: 'ธุรกรรมที่ต่างจากกลุ่มปกติอาจเกิดจากเวลา สถานที่ หรือยอดเงินที่เปลี่ยนไป จึงต้องตรวจหลักฐานก่อนสรุปว่าเป็นการทุจริต โรงงานใช้หลักเดียวกันสังเกตความร้อนและแรงสั่นสะเทือนของเครื่องจักรได้',
    action: 'ดูรายการที่แตกต่าง', Scene: FraudScene,
  },
  {
    id: 'stock', title: 'วางแผนสินค้าแต่ละสาขา', english: 'Inventory & Supply Chain', icon: PackageCheck,
    description: 'จัดกลุ่มสาขาตามรูปแบบยอดขาย เพื่อเลือกสินค้าที่ควรมีและวางเส้นทางขนส่ง',
    more: 'สาขาย่านออฟฟิศอาจขายอาหารพร้อมทานได้ดี ส่วนสาขาย่านหมู่บ้านอาจขายของใช้แพ็กใหญ่ได้มาก การวางสต็อกตามกลุ่มช่วยลดทั้งสินค้าขาดและสินค้าค้าง',
    action: 'ดูขั้นตอนวางแผนสินค้า', Scene: StockScene,
  },
  {
    id: 'recommend', title: 'แนะนำสินค้าและสื่อ', english: 'Recommendation Systems', icon: ShoppingBag,
    description: 'ใช้กลุ่มสินค้าที่คล้ายกันหรือกลุ่มผู้ใช้ที่มีรสนิยมใกล้กัน เพื่อช่วยเลือกรายการแนะนำ',
    more: 'ระบบอาจใช้ประวัติการเข้าชมและการให้คะแนนหาความคล้าย เมื่อผู้ใช้สนใจสินค้าหรือสื่อหนึ่งรายการ ระบบจึงเสนอรายการอื่นจากกลุ่มเดียวกัน',
    action: 'ดูตัวอย่างรายการแนะนำ', Scene: RecommendationScene,
  },
  {
    id: 'complaint', title: 'จัดกลุ่มข้อร้องเรียน', english: 'Document & Complaint Clustering', icon: MessageSquareText,
    description: 'จัดข้อความที่พูดถึงเรื่องเดียวกัน เพื่อเห็นปัญหาหลักและส่งต่อให้ทีมที่ดูแล',
    more: 'การวิเคราะห์ข้อความ (Text Mining) แปลงข้อความเป็นข้อมูลที่ใช้วัดความคล้ายได้ ระบบจึงช่วยจัดหมวดข้อร้องเรียนจำนวนมาก เช่น แยกเรื่องพัสดุออกจากเรื่องระบบล่ม',
    action: 'ดูข้อความเข้ากลุ่ม', Scene: ComplaintScene,
  },
  {
    id: 'prep', title: 'เตรียมข้อมูลก่อนสร้างโมเดล', english: 'Clustering for Data Preparation', icon: GitFork,
    description: 'แบ่งข้อมูลก่อน แล้วใช้ข้อมูลของแต่ละกลุ่มสร้างแบบจำลองของกลุ่มนั้น',
    more: 'ใบเนื้อหายกตัวอย่างการใช้ K-Means แบ่งลูกค้าเป็นสามกลุ่ม แล้วสร้าง Decision Tree แยกสามต้น วิธีนี้ช่วยให้แต่ละโมเดลเรียนรู้ลักษณะของกลุ่มได้ ควรประเมินผลเทียบกับโมเดลเดียวเพื่อดูว่าวิธีใดเหมาะกว่า',
    action: 'ดูขั้นตอนเตรียมข้อมูล', Scene: PreparationScene,
  },
];

function ApplicationCard({ useCase }: { useCase: typeof cases[number] }) {
  const [run, setRun] = useState(0);
  const { title, english, description, more, action, icon: Icon, Scene } = useCase;
  return <article className="cl-card cl-case" id="cl-case" aria-labelledby="cl-case-title">
    <div className="cl-card-head">
      <div className="cl-case-heading">
        <span className="cl-case-icon"><Icon size={25} aria-hidden="true"/></span>
        <div><h3 id="cl-case-title">{title}</h3><p lang="en">{english}</p></div>
      </div>
      <button type="button" className="button primary" onClick={() => setRun(previous => previous + 1)}>
        {run ? <ListRestart size={16} aria-hidden="true"/> : <Play size={16} aria-hidden="true"/>}
        {run ? 'เล่นอีกครั้ง' : action}
      </button>
    </div>
    <Scene key={run} playing={run > 0}/>
    <p className="cl-note">{description}</p>
    <details className="cl-more"><summary>อ่านเพิ่มเติม</summary><p>{more}</p></details>
  </article>;
}

export function ClusteringApplications() {
  const [selected, setSelected] = useState(0);
  return <div className="cl-lesson">
    <div className="cl-cases" role="group" aria-label="เลือกตัวอย่างการประยุกต์ใช้งาน">
      {cases.map(({ id, title, english, icon: Icon }, index) => <button type="button" key={id}
        aria-pressed={selected === index} aria-controls="cl-case" onClick={() => setSelected(index)}>
        <span className="cl-case-icon"><Icon size={21} aria-hidden="true"/></span>
        <span><strong>{title}</strong><small lang="en">{english}</small></span>
      </button>)}
    </div>
    <ApplicationCard key={cases[selected].id} useCase={cases[selected]}/>
    {selected === 0 && <Link className="button primary" to={kmeansPath("applications")}>ดูอีกกรณี • ใช้ K-Means แบ่งลูกค้าจากอายุและยอดซื้อ</Link>}
    <p className="cl-source">อ้างอิง ใบเนื้อหาการจัดกลุ่มข้อมูล (Clustering) หัวข้อการประยุกต์ใช้งาน · ข้อมูลและแผนภาพเป็นตัวอย่างประกอบการเรียน</p>
  </div>;
}
