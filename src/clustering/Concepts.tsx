import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, ChartScatter, Check, RotateCcw, Tag } from 'lucide-react';
import './clustering.css';

const clusterNames = ['กลุ่ม 1', 'กลุ่ม 2', 'กลุ่ม 3'];
const clusterPositions = [
  { x: 19, y: 65, width: 26, height: 42 },
  { x: 51, y: 30, width: 29, height: 41 },
  { x: 82, y: 68, width: 27, height: 43 },
];
const points = [
  { x: 11, y: 67, group: 0 }, { x: 18, y: 53, group: 0 }, { x: 23, y: 74, group: 0 }, { x: 27, y: 61, group: 0 },
  { x: 42, y: 32, group: 1 }, { x: 48, y: 19, group: 1 }, { x: 53, y: 39, group: 1 }, { x: 60, y: 29, group: 1 },
  { x: 74, y: 66, group: 2 }, { x: 80, y: 79, group: 2 }, { x: 85, y: 58, group: 2 }, { x: 91, y: 73, group: 2 },
].map((point, index) => ({ ...point, id: String.fromCharCode(65 + index) }));

// A grouping stays the same when the three colors are renamed.
const colorOrders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

type GroupingReview = { missing: number } | { revisit: string[] };

function checkGrouping(painted: Record<string, number>): GroupingReview {
  const missing = points.filter(point => painted[point.id] === undefined).length;
  if (missing) return { missing };

  const differences = colorOrders.map(order =>
    points.filter(point => painted[point.id] !== order[point.group]).map(point => point.id));
  return { revisit: differences.reduce((fewest, ids) => ids.length < fewest.length ? ids : fewest) };
}

type PlotProps = {
  label: string;
  groups?: boolean[];
  painted?: Record<string, number>;
  onPaint?: (id: string) => void;
  showLetters?: boolean;
  activeGroup?: number;
  reviewPoints?: string[];
};

function ScatterPlot({ label, groups, painted, onPaint, showLetters, activeGroup, reviewPoints }: PlotProps) {
  return <div className="cl-scatter" data-active-group={activeGroup} role="group" aria-label={label}>
    <span className="cl-axis-y">ลักษณะ Y</span>
    <div className="cl-plot">
      {groups && clusterPositions.map(({ x, y, width, height }, group) => <span key={group} aria-hidden="true"
        className="cl-enclosure" data-tone={group} data-visible={groups[group]}
        style={{ left: x + '%', top: y + '%', width: width + '%', height: height + '%' }}>
        <span>{group + 1}</span>
      </span>)}
      {points.map((point, index) => {
        const tone = groups?.[point.group] ? point.group : painted?.[point.id];
        const needsReview = reviewPoints?.includes(point.id);
        const props = {
          className: `cl-point ${showLetters ? 'cl-lettered' : ''}`,
          'data-tone': tone,
          'data-active': activeGroup !== undefined && tone === activeGroup ? true : undefined,
          style: { left: point.x + '%', top: point.y + '%', '--point-delay': `${index * 24}ms` } as CSSProperties,
        };
        return onPaint
          ? <button key={point.id} type="button" {...props} onClick={() => onPaint(point.id)}
              aria-label={`จุด ${point.id} · ${tone === undefined ? 'ยังไม่ได้จัดกลุ่ม' : clusterNames[tone]}${needsReview ? ' · ลองทบทวน' : ''}`}>
              {point.id}{needsReview && <span className="cl-point-review" aria-hidden="true">!</span>}
            </button>
          : <span key={point.id} {...props} aria-hidden="true">{showLetters && point.id}</span>;
      })}
    </div>
    <span className="cl-axis-x">ลักษณะ X</span>
  </div>;
}

function GroupOptions({ label, active, onSelect }: { label: string; active: boolean[]; onSelect: (group: number) => void }) {
  return <div className="cl-actions" role="group" aria-label={label}>
    {clusterNames.map((name, group) => <button key={name} type="button" className="cl-group-button"
      data-tone={group} aria-pressed={active[group]} onClick={() => onSelect(group)}>
      <span aria-hidden="true">{group + 1}</span>{name}
    </button>)}
  </div>;
}

function BeforeAfter() {
  const [grouped, setGrouped] = useState(false);
  return <section className="cl-card cl-feature" aria-labelledby="cl-definition">
    <div className="cl-card-head">
      <div>
        <h3 id="cl-definition">Clustering คืออะไร?</h3>
        <p><strong>Clustering เป็น Unsupervised Learning</strong> หรือการเรียนรู้แบบไม่มีผู้สอน ระบบจัดข้อมูลที่คล้ายกันให้อยู่กลุ่มเดียวกัน โดยเริ่มจากข้อมูลที่ยังไม่มีป้ายกำกับกลุ่ม</p>
      </div>
      <div className="cl-switch" role="group" aria-label="เปรียบเทียบก่อนและหลังจัดกลุ่ม">
        <button type="button" aria-pressed={!grouped} onClick={() => setGrouped(false)}>ก่อนจัดกลุ่ม</button>
        <button type="button" aria-pressed={grouped} onClick={() => setGrouped(true)}>หลังจัดกลุ่ม</button>
      </div>
    </div>
    <figure className="cl-figure">
      <ScatterPlot label={grouped ? 'จุดชุดเดิมแบ่งเป็นสามกลุ่ม' : 'จุดสีเทาที่ยังไม่แบ่งกลุ่ม'}
        groups={[grouped, grouped, grouped]}/>
      <figcaption aria-live="polite"><ChartScatter size={18} aria-hidden="true"/>
        {grouped ? 'ข้อมูลที่คล้ายกันถูกจัดให้อยู่ในกลุ่มเดียวกัน' : 'ข้อมูลที่ยังไม่ได้แบ่งกลุ่ม'}
      </figcaption>
    </figure>
    <LearningComparison/>
  </section>;
}

function LearningComparison() {
  return <section className="cl-learning-comparison" aria-labelledby="cl-comparison">
    <h4 id="cl-comparison">มีเฉลยกับไม่มีเฉลย ต่างกันอย่างไร?</h4>
    <div className="cl-compare">
      <article className="cl-compare-card">
        <h5>Classification · มีคลาสกำกับ</h5>
        <p>เรียนจากข้อมูลที่มีเฉลย เช่น ใช้ประวัติลูกค้าที่รู้แล้วว่าใครซื้อซ้ำ เพื่อฝึกทำนายว่าลูกค้ารายใหม่จะซื้อซ้ำไหม</p>
        <div className="cl-compare-picture" role="img" aria-label="ข้อมูลลูกค้าแต่ละคนมีป้ายกำกับว่าซื้อซ้ำหรือไม่ซื้อซ้ำ">
          {['ซื้อซ้ำ', 'ไม่ซื้อซ้ำ', 'ซื้อซ้ำ'].map((outcome, index) => <span key={index} data-tone={outcome === 'ซื้อซ้ำ' ? 0 : 1}>
            <Tag size={17} aria-hidden="true"/> {outcome}
          </span>)}
        </div>
      </article>
      <article className="cl-compare-card">
        <h5>Clustering · ค้นหากลุ่มจากข้อมูล</h5>
        <p>ค้นหารูปแบบจากข้อมูลที่ไม่มีเฉลย เช่น ใช้ Clustering จัดกลุ่มลูกค้าตามความถี่และยอดซื้อ โดยยังไม่มีป้ายว่าลูกค้าคนไหนอยู่กลุ่มใด</p>
        <div className="cl-compare-picture cl-unlabelled" role="img" aria-label="จุดข้อมูลไร้ป้ายกำกับ แบ่งออกเป็นสองกลุ่มตามความคล้ายคลึง">
          <span className="cl-mini-dots">{Array.from({ length: 6 }, (_, i) => <i key={i}/>)}</span>
          <ArrowRight size={22} aria-hidden="true"/>
          <span className="cl-mini-dots" data-tone={0}><i/><i/><i/></span>
          <span className="cl-mini-dots" data-tone={1}><i/><i/><i/></span>
        </div>
      </article>
    </div>
  </section>;
}

function ClusterPrinciple() {
  const [visible, setVisible] = useState([true, true, true]);
  return <section className="cl-card" aria-labelledby="cl-principle">
    <div className="cl-card-head"><div>
      <h3 id="cl-principle">หลักการจัดกลุ่ม</h3>
      <p>ข้อมูลที่คล้ายกันอยู่กลุ่มเดียวกัน ส่วนข้อมูลที่แตกต่างกันถูกแยกออกจากกัน</p>
    </div></div>
    <GroupOptions label="แสดงหรือซ่อนสีของแต่ละกลุ่ม" active={visible}
      onSelect={group => setVisible(previous => previous.map((shown, index) => index === group ? !shown : shown))}/>
    <ScatterPlot label="กราฟสำหรับเปิดหรือซ่อนสีแต่ละกลุ่ม" groups={visible}/>
    <p className="cl-note">เริ่มจัดกลุ่มได้โดยไม่ต้องตั้งชื่อไว้ล่วงหน้า ผู้วิเคราะห์จึงใช้ความรู้ในงานเพื่อตีความและตั้งชื่อกลุ่มที่พบ</p>
    <details className="cl-more">
      <summary>อ่านเพิ่มเติม</summary>
      <p>การจัดกลุ่มไม่มีเฉลยให้เทียบโดยตรง จึงต้องใช้ค่าสถิติและความรู้ในงานช่วยประเมินความเหมาะสม เช่น ดูอายุและยอดซื้อของสมาชิกก่อนตั้งชื่อกลุ่มลูกค้า</p>
    </details>
  </section>;
}

function GroupingPractice() {
  const [selected, setSelected] = useState(0);
  const [painted, setPainted] = useState<Record<string, number>>({});
  const [example, setExample] = useState(false);
  const [review, setReview] = useState<GroupingReview>();
  const reviewPoints = review && 'revisit' in review ? review.revisit : undefined;

  function reset() {
    setSelected(0);
    setPainted({});
    setExample(false);
    setReview(undefined);
  }

  function paint(id: string) {
    if (painted[id] === selected) return;
    setPainted(previous => ({ ...previous, [id]: selected }));
    setReview(undefined);
  }

  return <section className="cl-card" aria-labelledby="cl-practice">
    <div className="cl-card-head"><div>
      <h3 id="cl-practice">ลองจัดกลุ่มด้วยตัวเอง</h3>
      <p>แบ่งจุดเป็น 3 กลุ่ม เลือกสีแล้วกดจุดที่อยู่ใกล้กันให้เป็นสีเดียวกัน</p>
    </div></div>
    {!example && <div className="cl-practice-controls">
      <GroupOptions label="เลือกสีสำหรับจัดกลุ่ม" active={clusterNames.map((_, group) => group === selected)} onSelect={setSelected}/>
      <span className="cl-brush-label" data-tone={selected} role="status">สีที่เลือก · {clusterNames[selected]}</span>
    </div>}
    <ScatterPlot label={example ? 'ตัวอย่างการจัดกลุ่มตามความใกล้กัน' : 'กราฟสำหรับลงสีแต่ละจุด'}
      groups={example ? [true, true, true] : undefined}
      painted={painted} showLetters activeGroup={example ? undefined : selected}
      reviewPoints={example ? undefined : reviewPoints}
      onPaint={example ? undefined : paint}/>
    <div className="cl-actions cl-practice-footer">
      {!example && <button type="button" className="button primary" onClick={() => setReview(checkGrouping(painted))}>
        <Check size={16} aria-hidden="true"/> ตรวจคำตอบ
      </button>}
      <button type="button" className="button secondary" onClick={() => setExample(!example)}>{example ? 'กลับไปลองเอง' : 'ดูตัวอย่างการจัดกลุ่ม'}</button>
      <button type="button" className="button secondary" onClick={reset}><RotateCcw size={16} aria-hidden="true"/> เริ่มใหม่</button>
      <span role="status">{example ? 'ตัวอย่างการแบ่งจุดที่อยู่ใกล้กันเป็น 3 กลุ่ม' : `จัดกลุ่มแล้ว ${Object.keys(painted).length} / ${points.length} จุด`}</span>
    </div>
    <div aria-live="polite">
      {!example && review && <p className="cl-practice-result" data-correct={reviewPoints?.length === 0}>
        {'missing' in review ? `ยังเหลือ ${review.missing} จุด ลงสีให้ครบก่อนตรวจคำตอบ`
          : review.revisit.length === 0 ? `ถูกต้องครบ ${points.length} จุด · จุดที่อยู่ใกล้กันอยู่ในกลุ่มเดียวกัน`
            : `ตรงกับตัวอย่าง ${points.length - review.revisit.length} / ${points.length} จุด · ลองดูว่าจุดที่มีเครื่องหมาย ! ควรอยู่กลุ่มเดียวกับจุดใกล้เคียงสีไหน`}
      </p>}
    </div>
  </section>;
}

export function ClusteringConcepts() {
  return <div className="cl-lesson">
    <BeforeAfter/>
    <ClusterPrinciple/>
    <GroupingPractice/>
    <p className="cl-source">อ้างอิง ใบเนื้อหาการจัดกลุ่มข้อมูล (Clustering) หัวข้อความหมาย · กราฟเป็นตัวอย่างประกอบการเรียน</p>
  </div>;
}
