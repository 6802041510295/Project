import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCourseHistory } from '../account/LearningSession';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { bayesPath, bayesSections, classificationUnit, url } from '../model';
import type { BayesSectionId } from '../model';
import { Progress, UnitIcon } from '../Shell';
import { calculate, weather } from './data';
import { Demo, Lab, LikelihoodTable, likelihoodFormula, PriorTable, priorFormula, SourceTable } from './Explorer';
import { Practice } from './Practice';

function Definition() {
  return <div className="dt-reading">
    <p><strong>Naïve Bayes</strong> ใช้ความน่าจะเป็นจากข้อมูลฝึกที่รู้ผลแล้ว เพื่อทำนายคลาสของข้อมูลใหม่</p>
    <ol className="dt-reading-steps dt-reading-steps-wide"><li>นับว่าแต่ละคลาสพบบ่อยแค่ไหน</li><li>นับว่าคุณลักษณะที่เห็นพบกี่ครั้งในคลาสนั้น</li><li>คูณค่าแล้วเลือกคลาสที่ได้คะแนนสูงสุด</li></ol>
    <p className="dt-example">สมมติว่า <strong>เมื่อรู้คลาสแล้ว คุณลักษณะแต่ละอย่างเป็นอิสระต่อกัน</strong> เราจึงคูณโอกาสพบเมฆดำกับโอกาสพบลมแรงในคลาสเดียวกันได้</p>
    <details className="dt-details"><summary>เกี่ยวกับทฤษฎีบทของเบย์</summary>
      <p><MathLine equation={'P(C\\mid X)=\\frac{P(C)P(X\\mid C)}{P(X)}'}/></p>
      <p>C คือคลาส และ X คือคุณลักษณะที่สังเกตได้ เมื่อเทียบคลาสสำหรับ X เดียวกัน ตัวหารเหมือนกัน จึงเทียบคะแนนก่อนหารได้</p>
    </details>
  </div>;
}

function Components() {
  return <>
    <DataTable caption="ส่วนประกอบของโจทย์ทำนายฝน" headers={['ส่วนประกอบ', 'ตัวอย่างในบทนี้']} rows={[
      ['ข้อมูลฝึก', 'บันทึกวันที่ 1–8 ที่รู้ผลจริงช่วงบ่ายแล้ว'], ['คุณลักษณะ', 'เมฆดำและลมแรงที่สังเกตตอนเช้า'],
      ['คลาสเป้าหมาย', 'ฝนตกหรือฝนไม่ตกช่วงบ่าย'], ['ข้อมูลใหม่', 'เช้าวันที่ 9 มีเมฆดำและลมแรง แต่ยังไม่รู้ผลช่วงบ่าย'],
    ]}/>
    <SourceTable dataset={weather}/>
  </>;
}

function Prior() {
  return <>
    <p><strong>Prior</strong> บอกว่าแต่ละคลาสพบบ่อยแค่ไหนในข้อมูลฝึก ก่อนดูเมฆหรือลมของวันใหม่</p>
    <div className="dt-math-equation"><MathLine equation={priorFormula}/></div>
    <p><strong>N(C)</strong> คือจำนวนวันในคลาส C · <strong>N</strong> คือจำนวนวันทั้งหมด</p>
    <p className="dt-example">ฝนตก 4 วัน จากทั้งหมด 8 วัน <MathLine equation="4/8=0.5000"/> ฝนไม่ตกก็ 4 จาก 8 วันเหมือนกัน</p>
    <PriorTable dataset={weather}/>
    <details className="dt-details"><summary>ดูบันทึกทั้ง 8 วัน</summary><SourceTable dataset={weather}/></details>
  </>;
}

function Likelihood() {
  const [rain] = calculate(weather);
  return <>
    <p><strong>Likelihood</strong> บอกว่าพบคุณลักษณะ X บ่อยแค่ไหนในคลาส C เครื่องหมาย <strong>|</strong> อ่านว่า “เมื่อทราบว่า”</p>
    <div className="dt-math-equation"><MathLine equation={likelihoodFormula}/></div>
    <p><strong>N(X,C)</strong> คือจำนวนตัวอย่างในคลาสที่ตรงกับ X · <strong>N(C)</strong> คือจำนวนตัวอย่างทั้งหมดในคลาสนั้น</p>
    <p className="dt-example">ดูเฉพาะ 4 วันที่ฝนตก มีลมแรง 3 วัน จึงได้ <MathLine equation="3/4=0.7500"/></p>
    <SourceTable dataset={weather} rows={rain.rows} caption="เฉพาะกลุ่มฝนตก"/>
    <LikelihoodTable dataset={weather}/>
  </>;
}

const sections = { definition: Definition, components: Components, prior: Prior, likelihood: Likelihood, steps: Demo, lab: Lab, practice: Practice };

export function BayesLesson({ section }: { section: BayesSectionId }) {
  const index = bayesSections.findIndex(item => item.id === section);
  const history = useCourseHistory();
  const visited = bayesSections.filter(item => item.id === section || history.includes(bayesPath(item.id))).length;
  const previous = bayesSections[index - 1], next = bayesSections[index + 1];
  const Content = sections[section];
  return <>
    <header className="lesson-banner orange dt-banner"><div className="lesson-banner-inner"><div className="lesson-heading">
      <span className="lesson-number">หน่วยที่ 3 · การจำแนกประเภทข้อมูล</span><h1>Naïve Bayes</h1><p>ทำนายคลาสด้วยความน่าจะเป็น</p></div>
      <div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={classificationUnit}/></div></div>
      <div className="lesson-banner-bottom"><div className="lesson-progress"><span>เปิดแล้ว {visited}/{bayesSections.length} หัวข้อ</span>
        <Progress label="ความคืบหน้าบท Naïve Bayes" value={Math.round(100 * visited / bayesSections.length)}/></div>
        <Link className="button secondary" to={url('lessons', classificationUnit)}>กลับหน่วยที่ 3</Link></div>
    </header>
    <article className="panel lesson-section dt-content" aria-labelledby="bayes-title"><div className="topic-heading"><span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
      <h2 id="bayes-title">{bayesSections[index].title}</h2></div><Content/></article>
    <nav className="lesson-navigation" aria-label="เปลี่ยนหัวข้อ Naïve Bayes">
      <Link className="button secondary" to={previous ? bayesPath(previous.id) : '/quiz/pre/3/3.4.2'}><ChevronLeft size={17}/>{previous ? 'หัวข้อก่อนหน้า' : 'แบบทดสอบก่อนเรียน'}</Link>
      <Link className="button primary" to={next ? bayesPath(next.id) : '/quiz/post/3/3.4.2'}>{next ? 'หัวข้อถัดไป' : 'แบบทดสอบหลังเรียน'}<ChevronRight size={17}/></Link>
    </nav>
    <p className="dt-source">อ้างอิง · ใบเนื้อหาวิชาเหมืองข้อมูล Naïve Bayes หน้า 1–7</p>
  </>;
}
