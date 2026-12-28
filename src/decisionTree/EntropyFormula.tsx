import katex from 'katex';
import 'katex/dist/katex.min.css';
import { decimal, distribution, entropy, purchases, split } from './math';

export function MathLine({ equation }: { equation: string }) {
  return <span className="dt-math-line" dangerouslySetInnerHTML={{ __html: katex.renderToString(equation) }}/>;
}

const fraction = (part: number, total: number) => `\\frac{${part}}{${total}}`;

export function EntropyEquation({ yes, no }: { yes: number; no: number }) {
  if (!yes || !no) return <MathLine equation="H=0"/>;
  const p = fraction(yes, yes + no);
  const q = fraction(no, yes + no);
  return <MathLine equation={`H=-(${p}\\log_2 ${p}+${q}\\log_2 ${q})\\approx ${decimal(entropy(yes, no))}`}/>;
}

export function EntropyTerms({ yes, no }: { yes: number; no: number }) {
  const total = yes + no;
  return <div className="dt-math-terms">
    {[{ label: 'ซื้อ', count: yes }, { label: 'ไม่ซื้อ', count: no }].map(({ label, count }) => {
      const ratio = fraction(count, total);
      const p = count / total;
      const contribution = count === 0 ? 0 : -p * Math.log2(p);
      return <div className="dt-box" key={label}>
        <strong>{label} {count} จาก {total} คน</strong>
        {count > 0 ? <>
          <MathLine equation={`-${ratio}\\times\\log_2\\left(${ratio}\\right)`}/>
          <MathLine equation={`\\approx -${ratio}\\times(${decimal(Math.log2(p))}) \\approx ${decimal(contribution)}`}/>
        </> : <p>สัดส่วนเป็น 0 ให้คิดส่วนนี้เป็น <strong>0</strong> ข้ามการกด log</p>}
      </div>;
    })}
  </div>;
}

export function EntropyResult({ yes, no }: { yes: number; no: number }) {
  return <>
    <EntropyTerms yes={yes} no={no}/>
    <p className="dt-math-result">บวกผลของ “ซื้อ” กับ “ไม่ซื้อ” ได้ <strong>Entropy {decimal(entropy(yes, no))}</strong></p>
  </>;
}

const counts = distribution(purchases);
const price = split(purchases, 'price');

export function EntropyBasics() {
  return <>
    <section className="dt-math-card dt-reading">
      <p>วัดว่าคำตอบปนกันแค่ไหน <strong>0</strong> คือคำตอบเหมือนกันหมด ส่วน <strong>1</strong> คือซื้อกับไม่ซื้อมีจำนวนเท่ากัน</p>
      <div className="dt-math-equation"><MathLine equation={'H=-(p_{\\text{yes}}\\,\\log_2 p_{\\text{yes}}+p_{\\text{no}}\\,\\log_2 p_{\\text{no}})'}/></div>
      <dl className="dt-math-key">
        <div><dt><MathLine equation="H"/></dt><dd>ค่า Entropy ที่เรากำลังหา</dd></div>
        <div><dt><MathLine equation={'p_{\\text{yes}},\\ p_{\\text{no}}'}/></dt><dd>สัดส่วนคนซื้อและไม่ซื้อ เอาจำนวนคนในคำตอบนั้นหารด้วยจำนวนคนทั้งหมด</dd></div>
        <div><dt><MathLine equation={'\\log_2'}/></dt><dd>ลอการิทึมฐาน 2 เช่น 2 ยกกำลัง −1 ได้ ½ ดังนั้น log₂(½) = −1</dd></div>
      </dl>
    </section>
    <details className="dt-details"><summary>อ่านสูตรแบบ Σ ในใบเนื้อหา</summary>
      <p><MathLine equation={'H(S)=-\\sum_{i=1}^{k}p_i\\log_2(p_i)'}/></p>
      <p><strong>S</strong> คือชุดข้อมูลที่กำลังดู · <strong>Σ</strong> คือบวกผลของแต่ละคลาส · <strong>i</strong> คือลำดับคลาส · <strong>k</strong> คือจำนวนคลาส (ที่นี่มี 2 คลาส) · <strong>pᵢ</strong> คือสัดส่วนของคลาสที่ i</p>
    </details>
  </>;
}

export function EntropySubstitution() {
  return <section className="dt-math-card dt-reading">
      <p>ลูกค้า <strong>7 คน</strong> ซื้อ <strong>4 คน</strong> ไม่ซื้อ <strong>3 คน</strong> ใช้สัดส่วน 4/7 กับ 3/7 แทนในสูตร แล้วบวกผลของทั้งสองฝั่ง</p>
      <EntropyResult yes={counts.yes} no={counts.no}/>
  </section>;
}

export function WeightedEntropyExample() {
  return <section className="dt-math-card dt-reading">
      <p>แต่ละกลุ่มมีคนไม่เท่ากัน กลุ่มใหญ่จึงมีน้ำหนักมากกว่า</p>
      <p className="dt-math-equation"><strong>Weighted Entropy</strong> = (น้ำหนักกลุ่มถูก × Entropy กลุ่มถูก) + (น้ำหนักกลุ่มแพง × Entropy กลุ่มแพง)</p>
      <p><strong>น้ำหนัก</strong> = จำนวนคนในกลุ่ม ÷ จำนวนคนทั้งหมด ส่วน <strong>Entropy ของกลุ่ม</strong> ให้คำนวณจากคนในกลุ่มนั้นเท่านั้น</p>
      <div className="dt-math-terms">
        <div className="dt-box"><strong>ราคาถูก · 3 จาก 7 คน</strong><p>ทั้ง 3 คนซื้อเหมือนกัน จึงมี Entropy = 0</p><MathLine equation={`${fraction(3, 7)}\\times 0=0`}/></div>
        <div className="dt-box"><strong>ราคาแพง · 4 จาก 7 คน</strong><p>ซื้อ 1 จาก 4 คน ไม่ซื้อ 3 จาก 4 คน จึงแทน ¼ กับ ¾ ในสูตร Entropy</p>
          <MathLine equation={`-(\\tfrac14\\log_2\\tfrac14+\\tfrac34\\log_2\\tfrac34)\\approx ${decimal(price.groups[1].entropy)}`}/>
          <MathLine equation={`${fraction(4, 7)}\\times ${decimal(price.groups[1].entropy)}\\approx ${decimal(price.groups[1].contribution)}`}/></div>
      </div>
      <p className="dt-math-result">บวกผลของสองกลุ่ม <MathLine equation={`0+${decimal(price.groups[1].contribution)}\\approx ${decimal(price.weighted)}`}/></p>
      <p className="dt-muted">สังเกตว่า 1/4 ใช้หา Entropy ในกลุ่มแพง ส่วน 4/7 ใช้เป็นน้ำหนักของกลุ่มแพง</p>
  </section>;
}
