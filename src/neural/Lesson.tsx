import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCourseHistory } from '../account/LearningSession';
import { DataTable } from '../decisionTree/Visuals';
import { MathLine } from '../decisionTree/EntropyFormula';
import { classificationUnit, neuralPath, neuralSections, url } from '../model';
import type { NeuralSectionId } from '../model';
import { Progress, UnitIcon } from '../Shell';
import { Demo, Diagram, Lab, sigmoidFormula, weightedFormula, WeightedExample } from './Explorer';
import { format, metrics, thresholdReview, trainingLoss } from './math';
import { Practice } from './Practice';

function Definition() {
  return <>
    <p><strong>Neural Network</strong> คือแบบจำลองที่มีโหนดเชื่อมกันเป็นชั้น เรียนรู้จากข้อมูลที่มีป้ายกำกับ แล้วให้คะแนนเพื่อทำนายคลาสของข้อมูลใหม่</p>
    <Diagram stage={0}/>
    <DataTable caption="หน้าที่ของแต่ละชั้น" headers={['ชั้น', 'ทำอะไร', 'ตัวอย่างคัดกรองกล่อง']} rows={[
      ['Input · ข้อมูลเข้า', 'รับคุณลักษณะเป็นตัวเลขตามลำดับที่ใช้ฝึก', 'ค่าจากกล้องและเซนเซอร์'],
      ['Hidden · ชั้นซ่อน', 'คูณน้ำหนัก บวกไบแอส แล้วผ่านฟังก์ชันกระตุ้น', 'รวมสัญญาณเป็นค่าชุดใหม่'],
      ['Output · ชั้นผลลัพธ์', 'ส่งคะแนนที่ใช้ตัดสินคลาส', 'คะแนนสำหรับตัดสินผ่านหรือส่งตรวจ'],
    ]}/>
  </>;
}

function Encoding() {
  return <>
    <p><strong>X</strong> คือสิ่งที่โครงข่ายรู้ตอนทำนาย ส่วน <strong>y</strong> คือผลจริงที่ใช้ฝึกและประเมิน เก็บไว้คนละส่วน</p>
    <DataTable caption="ตัวอย่างแปลงข้อมูลเป็นตัวเลข" headers={['แบบ', 'วิธี', 'ตัวอย่าง']} rows={[
      ['รหัสสองค่า', 'กำหนด 0 กับ 1 ให้ชัดเจน', 'แดดออก = 1, ไม่ใช่ = 0'],
      ['One-hot', 'หนึ่งช่องต่อหมวดหมู่ตามลำดับเดิม', '[แดดออก, เมฆครึ้ม, ฝนตก] → ฝนตกคือ [0,0,1]'],
      ['ป้ายกำกับ y', 'เข้ารหัสผลจริงแยกจาก X', 'ไม่ซื้อ = 0, ซื้อ = 1'],
    ]}/>
    <div className="dt-box"><h3>ปรับสเกล Min–Max</h3><p>ใช้ค่าต่ำสุดและสูงสุดจาก <strong>ชุดฝึก</strong> ชุดเดียวกันตอนแปลงชุดตรวจสอบ ชุดทดสอบ และข้อมูลใหม่ โดยค่าสูงสุดต้องมากกว่าค่าต่ำสุด</p>
      <p className="dt-formula"><MathLine equation={"x'=\\frac{x-x_{\\min}}{x_{\\max}-x_{\\min}}=\\frac{50-20}{60-20}=0.75"}/></p></div>
  </>;
}

function Activation() {
  return <>
    <p><strong>x</strong> คือค่าที่รับเข้า · <strong>w</strong> คือน้ำหนักของเส้นเชื่อม · <strong>b</strong> คือไบแอสที่บวกหนึ่งครั้งต่อโหนด · <strong>z</strong> คือค่าก่อนกระตุ้น</p>
    <p className="dt-math-equation"><MathLine equation={weightedFormula}/></p>
    <p>ตัวอย่าง กล้องพบรอยบุบ (x₁ = 1) เซนเซอร์ไม่พบการสั่น (x₂ = 0)</p>
    <WeightedExample input={[1, 0]} node={{ weights: [0.8, 0.6], bias: -0.4 }}/>
    <p>Activation แปลง <strong>z</strong> เป็นค่าที่ส่งต่อ ฟังก์ชันไม่เชิงเส้นช่วยให้โครงข่ายเรียนรู้รูปแบบที่ซับซ้อนได้</p>
    <DataTable caption="ตัวอย่างฟังก์ชันกระตุ้นและกฎตัดสิน" headers={['วิธี', 'อ่านผลอย่างไร']} rows={[
      ['Step', 'เมื่อ z > 0 ให้ 1 และเมื่อ z ≤ 0 ให้ 0 ดังนั้น z = 0 ได้ 0'],
      ['Sigmoid', <><MathLine equation={sigmoidFormula}/> · เมื่อ z = 0 จะได้ 0.50 จากนั้นนำคะแนนไปเทียบเกณฑ์</>],
      ['หลายคลาส', 'อาจให้หนึ่งคะแนนต่อคลาส เช่น ผ่าน ส่งซ่อม คัดทิ้ง แล้วเลือกคะแนนสูงสุดตามกฎที่กำหนด'],
    ]}/>
    <details className="dt-details"><summary>ตัวอย่างทำนายการซื้อด้วยโหนดเดียว</summary>
      <p>ในใบเนื้อหา w = −1.5 และ b = 0.5 ถ้าแดดออก x = 1 จึงได้ z = −1.0 ทำนายว่าไม่ซื้อ ถ้าไม่แดดออก x = 0 จึงได้ z = 0.5 ทำนายว่าซื้อ</p>
    </details>
  </>;
}

function Training() {
  return <>
    <ol className="dt-reading-steps">
      <li><strong>Forward</strong> ส่ง X ผ่านชั้นซ่อนไปจนได้คะแนน เช่น โครงข่ายให้คะแนนกล่องมีตำหนิ 0.20</li>
      <li><strong>Loss</strong> ใช้ผลจริง y = 1 เทียบกับคะแนน เพื่อวัดว่าทำนายพลาดเท่าไร</li>
      <li><strong>Backpropagation</strong> ไล่จากชั้นผลลัพธ์ย้อนกลับ เพื่อหาว่าน้ำหนักและไบแอสแต่ละตัวมีผลต่อ Loss อย่างไร</li>
      <li><strong>ปรับแล้วฝึกซ้ำ</strong> ตัวปรับพารามิเตอร์ใช้ค่าความชันที่ย้อนกลับมา อัตราการเรียนรู้กำหนดขนาดของการปรับ</li>
    </ol>
    <p className="dt-note">ตอนฝึกแบบนี้ใช้ฟังก์ชันที่คำนวณความชันได้ เช่น Sigmoid ตอนทำนายข้อมูลใหม่ใช้พารามิเตอร์ที่ฝึกเสร็จแล้ว</p>
    <DataTable caption="ตัวอย่าง Loss ในแต่ละรอบ" headers={['รอบ', 'ชุดฝึก', 'ชุดตรวจสอบ']} rows={trainingLoss}/>
    <p>รอบ 2 มี Loss ชุดตรวจสอบต่ำสุด รอบ 3 ฝึกได้ดีขึ้นแต่ตรวจสอบแย่ลง เป็นสัญญาณของ <strong>Overfitting</strong> ให้กันชุดทดสอบไว้จนเลือกแบบจำลองแล้ว</p>
  </>;
}

function Evaluation() {
  const { accuracy, precision, recall } = metrics(6, 3, 4, 37);
  return <>
    <p>จากกล่อง 50 ใบ มีตำหนิจริง 10 ใบ ระบบส่งตรวจ 9 ใบ และพบตำหนิจริง 6 ใบ</p>
    <DataTable caption="Confusion Matrix · ตำหนิเป็นคลาสบวก" headers={['ผลที่ระบบทำนาย', 'มีตำหนิจริง', 'ไม่มีตำหนิจริง']} rows={[
      ['ส่งตรวจ', 'TP = 6', 'FP = 3'], ['ผ่าน', 'FN = 4', 'TN = 37'],
    ]}/>
    <DataTable caption="ตัวชี้วัดและตัวอย่างแทนค่า" headers={['ตัวชี้วัด', 'อ่านว่า', 'คำนวณจากตัวอย่าง']} rows={[
      ['Accuracy', 'ทายถูกจากกล่องทั้งหมด', `(6 + 37) ÷ 50 = ${format(100 * accuracy, 0)}%`],
      ['Precision', 'กล่องที่ส่งตรวจแล้วมีตำหนิจริง', `6 ÷ (6 + 3) ≈ ${format(100 * precision, 1)}%`],
      ['Recall', 'ตำหนิจริงที่ตรวจเจอ', `6 ÷ (6 + 4) = ${format(100 * recall, 0)}%`],
    ]}/>
    <details className="dt-details"><summary>ตัวอย่างเลือกเกณฑ์เมื่อเจ้าหน้าที่ตรวจได้ไม่เกิน 16 กล่อง</summary>
      <p>ชุดตรวจสอบมีตำหนิจริง 12 กล่อง เลือกเกณฑ์ที่ลดจำนวนกล่องตำหนิที่หลุดและยังอยู่ในกำลังตรวจ</p>
      <DataTable caption="เทียบเกณฑ์บนชุดตรวจสอบ" headers={['เกณฑ์', 'ส่งตรวจ', 'พบตำหนิจริง', 'ตำหนิหลุด']} rows={thresholdReview.map(([t, sent, found]) => [format(t), sent, found, 12 - found])}/>
      <p>เลือก <strong>0.40</strong> เพราะส่งตรวจ 15 กล่องและตำหนิหลุด 2 กล่อง หลังเลือกแล้วจึงวัดผลบนชุดทดสอบ</p>
    </details>
    <p className="dt-muted">โครงข่ายหลายชั้นเรียนรู้ความสัมพันธ์ซับซ้อนได้ แต่ต้องมีข้อมูลฝึกที่เป็นตัวแทนของงานจริง และอธิบายผลรายชิ้นได้ยากขึ้น</p>
  </>;
}

const sections = { definition: Definition, encoding: Encoding, activation: Activation, training: Training, steps: Demo, evaluation: Evaluation, lab: Lab, practice: Practice };

export function NeuralLesson({ section }: { section: NeuralSectionId }) {
  const index = neuralSections.findIndex(item => item.id === section);
  const history = useCourseHistory();
  const visited = neuralSections.filter(item => item.id === section || history.includes(neuralPath(item.id))).length;
  const previous = neuralSections[index - 1], next = neuralSections[index + 1];
  const Content = sections[section];
  return <>
    <header className="lesson-banner orange dt-banner"><div className="lesson-banner-inner"><div className="lesson-heading">
      <span className="lesson-number">หน่วยที่ 3 · การจำแนกประเภทข้อมูล</span><h1>Neural Network</h1><p>การจำแนกประเภทด้วยโครงข่ายประสาทเทียม</p></div>
      <div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={classificationUnit}/></div></div>
      <div className="lesson-banner-bottom"><div className="lesson-progress"><span>เปิดแล้ว {visited}/{neuralSections.length} หัวข้อ</span>
        <Progress label="ความคืบหน้าบท Neural Network" value={Math.round(100 * visited / neuralSections.length)}/></div>
        <Link className="button secondary" to={url('lessons', classificationUnit)}>กลับหน่วยที่ 3</Link></div>
    </header>
    <article className="panel lesson-section dt-content" aria-labelledby="neural-title"><div className="topic-heading"><span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
      <h2 id="neural-title">{neuralSections[index].title}</h2></div><Content/></article>
    <nav className="lesson-navigation" aria-label="เปลี่ยนหัวข้อ Neural Network">
      <Link className="button secondary" to={previous ? neuralPath(previous.id) : '/quiz/pre/3/3.4.4'}><ChevronLeft size={17}/>{previous ? 'หัวข้อก่อนหน้า' : 'แบบทดสอบก่อนเรียน'}</Link>
      <Link className="button primary" to={next ? neuralPath(next.id) : '/quiz/post/3/3.4.4'}>{next ? 'หัวข้อถัดไป' : 'แบบทดสอบหลังเรียน'}<ChevronRight size={17}/></Link>
    </nav>
    <p className="dt-source">อ้างอิง · ใบเนื้อหาวิชาเหมืองข้อมูล Neural Network หน้า 1–7</p>
  </>;
}
