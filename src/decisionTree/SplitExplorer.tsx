import { useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { TrainingTable } from './Visuals';
import { EntropyEquation, EntropyResult, MathLine } from './EntropyFormula';
import { decimal, distribution, entropy, features, featureLabels, featureValues, purchases, rankedSplits, split } from './math';
import type { Feature } from './math';

export function EntropyMixer() {
  const [rows, setRows] = useState(purchases);
  const { yes, no } = distribution(rows);
  const value = entropy(yes, no);
  return <section className="dt-box dt-mixer">
    <div>
      <h3>ลองเปลี่ยนคำตอบของลูกค้า</h3>
      <p className="dt-muted">เปลี่ยนคำตอบในคอลัมน์ “ซื้อสินค้า?” แล้วดูว่า Entropy เปลี่ยนยังไง</p>
      <TrainingTable rows={rows} caption="ข้อมูลลูกค้า 7 คน"
        onEdit={(id, change) => setRows(current => current.map(row => row.id === id ? { ...row, ...change } : row))}/>
      <button className="button secondary" type="button" onClick={() => setRows(purchases)}><RotateCcw size={16}/> คืนข้อมูลเดิม</button>
    </div>
    <div className="dt-meter-box" role="status">
      <span>Entropy</span><strong>{decimal(value)}</strong>
      <meter min={0} max={1} value={value} aria-label="ความปะปนจาก 0 ถึง 1"/>
      <span>ซื้อ {yes}/{rows.length} · ไม่ซื้อ {no}/{rows.length}</span>
      <b>{value === 0 ? 'คลาสเดียว' : value === 1 ? 'ปะปนสูงสุด' : 'มีสองคลาสปะปน'}</b>
    </div>
    <details className="dt-details dt-mixer-math"><summary>ดูการแทนค่าจากตาราง</summary><EntropyResult yes={yes} no={no}/></details>
  </section>;
}

const parent = distribution(purchases);
const steps = ['ก่อนแบ่ง', 'แยกตามเงื่อนไข', 'คำนวณ Entropy', 'ถ่วงน้ำหนัก', 'หา Information Gain'];
const ranking = rankedSplits(purchases);

export function SplitExplorer({ gain = false }: { gain?: boolean }) {
  const [feature, setFeature] = useState<Feature>('price');
  const [stage, setStage] = useState(gain ? 4 : 0);
  const [answer, setAnswer] = useState<Feature>();
  const result = split(purchases, feature);
  const last = gain ? 4 : 3;

  function choose(feature: Feature) {
    setFeature(feature);
    setStage(current => Math.max(current, 1));
  }

  return <>
    <section className="dt-box dt-split">
      <div className="dt-toolbar">
        <h3>แบ่งลูกค้า 7 รายจากใบเนื้อหา</h3>
        <div className="dt-controls" role="group" aria-label="แอตทริบิวต์ที่ใช้แบ่ง">
          {features.map(item => <button key={item} type="button" className="button secondary" onClick={() => choose(item)}
            aria-pressed={feature === item}>{featureLabels[item]}</button>)}
        </div>
      </div>
      <div className="dt-stepper" role="group" aria-label="ขั้นการคำนวณ">{steps.slice(0, last + 1).map((name, index) =>
        <button key={name} type="button" aria-current={index === stage ? 'step' : undefined} onClick={() => setStage(index)}>{index + 1}. {name}</button>)}
      </div>
      <div className="dt-split-source">
        <div><strong>ข้อมูลทั้งหมด</strong><p>ซื้อ {parent.yes}/7 · ไม่ซื้อ {parent.no}/7</p></div>
        <div className="dt-metric"><small>Entropy ก่อนแบ่ง</small><strong>{decimal(parent.entropy)}</strong></div>
      </div>
      <TrainingTable caption="ชุดข้อมูลก่อนแบ่ง"/>
      {stage === 0 && <EntropyResult yes={parent.yes} no={parent.no}/>}
      {stage > 0 && <>
        <div className="dt-split-arrow"><ArrowDown size={20}/> {featureLabels[feature]}</div>
        <div key={feature} className="dt-split-groups">
          {result.groups.map(group => <div className="dt-split-group" key={group.value}>
            <strong>{featureValues[feature][group.value]}</strong>
            <TrainingTable rows={group.members} columns={[feature]} caption={`${featureLabels[feature]} ${featureValues[feature][group.value]}`}/>
            <span>ซื้อ {group.yes} · ไม่ซื้อ {group.no}</span>
            {stage >= 2 && <div className="dt-formula"><span>Entropy ของกลุ่ม</span><br/><EntropyEquation yes={group.yes} no={group.no}/></div>}
            {stage >= 3 && <div className="dt-formula">
              น้ำหนัก × Entropy<br/><MathLine equation={`\\frac{${group.members.length}}{${purchases.length}}\\times ${decimal(group.entropy)}\\approx ${decimal(group.contribution)}`}/>
            </div>}
          </div>)}
        </div>
      </>}
      {stage >= 3 && <div className="dt-total" role="status">
        <span>Weighted Entropy = บวกผลของทั้งสองกลุ่ม</span><MathLine equation={`${result.groups.map(group => decimal(group.contribution)).join('+')}\\approx ${decimal(result.weighted)}`}/>
      </div>}
      {stage === 4 && <div className="dt-total dt-gain-total" role="status">
        <span>Information Gain = {decimal(parent.entropy)} − {decimal(result.weighted)}</span><strong>{decimal(result.gain)}</strong>
      </div>}
      <div className="dt-toolbar">
        <button type="button" className="button secondary" onClick={() => setStage(stage - 1)} disabled={!stage}><ChevronLeft size={17}/> ย้อนขั้น</button>
        <button type="button" className="button primary" onClick={() => setStage(stage + 1)} disabled={stage === last}>ขั้นถัดไป <ChevronRight size={17}/></button>
      </div>
    </section>
    {gain && <section className="dt-box dt-ranking">
      <h3>ลองเลือกโหนดราก</h3><p className="dt-muted">กดแถบที่มีค่า <strong>Gain สูงสุด</strong></p>
      {features.map(item => {
        const score = ranking.find(result => result.feature === item)!;
        return <button type="button" className="dt-rank-row" key={item} aria-pressed={answer === item} onClick={() => { choose(item); setAnswer(item); }}>
          <strong>{featureLabels[item]}</strong>
          <span className="dt-rank-track"><span style={{ width: `${Math.round(score.gain * 100)}%` }}/></span>
          <span>Gain {decimal(score.gain)} · Weighted {decimal(score.weighted)}</span>
        </button>;
      })}
      {answer && <p className="dt-note" role="status">{answer === ranking[0].feature ? 'ถูกต้อง ราคาให้ Gain สูงสุดและ Weighted Entropy ต่ำสุด' : 'ลองเทียบทั้งสามแถบอีกครั้ง ค่า Gain ยิ่งมาก ความปะปนยิ่งลดลง'} <ArrowRight size={16}/></p>}
      <details className="dt-details"><summary>ค่าทศนิยมในใบเนื้อหา</summary><p>ใบเนื้อหาปัดผลระหว่างทาง จึงได้ Weighted Entropy ของโปรโมชัน 0.8572 และ Gain 0.1280 ในเว็บคำนวณด้วยค่าเต็มแล้วปัดตอนแสดงผล จึงได้ 0.8571 และ 0.1281 ทั้งสองวิธีให้ลำดับเดียวกัน</p></details>
    </section>}
  </>;
}
