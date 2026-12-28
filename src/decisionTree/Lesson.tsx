import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCourseHistory } from '../account/LearningSession';
import { classificationUnit, decisionTreePath, decisionTreeSections, url } from '../model';
import type { DecisionTreeSectionId } from '../model';
import { Progress, UnitIcon } from '../Shell';
import { Build, Definition, Entropy, Gain, LabLesson, PracticeLesson, Rules, Structure } from './Reading';

const sections: Record<Exclude<DecisionTreeSectionId, 'entropy'>, () => React.JSX.Element> = {
  definition: Definition, structure: Structure, gain: Gain,
  build: Build, rules: Rules, lab: LabLesson, practice: PracticeLesson,
};

const entropyPages = ['Entropy คืออะไร', 'แทนค่าในสูตร Entropy', 'หา Weighted Entropy'] as const;
const entropyPagePath = (step: number) => `${decisionTreePath('entropy')}${step === 1 ? '' : `?step=${step}`}`;

export function DecisionTreeLesson({ section }: { section: DecisionTreeSectionId }) {
  const index = decisionTreeSections.findIndex(item => item.id === section);
  const history = useCourseHistory();
  const visited = decisionTreeSections.filter(item => item.id === section || history.includes(decisionTreePath(item.id))).length;
  const { title } = decisionTreeSections[index];
  const previous = decisionTreeSections[index - 1];
  const next = decisionTreeSections[index + 1];
  const [search] = useSearchParams();
  const requestedStep = search.get('step');
  const entropyStep = section !== 'entropy' ? null : requestedStep === '2' ? 2 : requestedStep === '3' ? 3 : 1;
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (entropyStep === null) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    stepHeading.current?.focus({ preventScroll: true });
  }, [entropyStep]);
  const Content = section === 'entropy' ? null : sections[section];
  const previousPath = entropyStep && entropyStep > 1 ? entropyPagePath(entropyStep - 1)
    : previous?.id === 'entropy' ? entropyPagePath(3) : previous ? decisionTreePath(previous.id) : '/quiz/pre/3/3.4.1';
  const nextPath = entropyStep && entropyStep < 3 ? entropyPagePath(entropyStep + 1)
    : next ? decisionTreePath(next.id) : '/quiz/post/3/3.4.1';
  return <>
    <header className="lesson-banner orange dt-banner">
      <div className="lesson-banner-inner"><div className="lesson-heading">
        <span className="lesson-number">หน่วยที่ 3 · การจำแนกประเภทข้อมูล</span>
        <h1>Decision Tree</h1><p>การจำแนกประเภทข้อมูลด้วยต้นไม้เพื่อการตัดสินใจ</p>
      </div><div className="lesson-banner-symbol"><UnitIcon index={classificationUnit}/></div></div>
      <div className="lesson-banner-bottom">
        <div className="lesson-progress"><span>เปิดแล้ว {visited}/{decisionTreeSections.length} หัวข้อ</span>
          <Progress label="ความก้าวหน้าบท Decision Tree" value={Math.round(100 * visited / decisionTreeSections.length)}/></div>
        <Link className="button secondary" to={url('lessons', classificationUnit)}>กลับหน่วยที่ 3</Link>
      </div>
    </header>
    <article className="panel lesson-section dt-content" id="chapter-topic" aria-labelledby="decision-tree-section">
      <div className="topic-heading"><span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
        <h2 id="decision-tree-section">{title}</h2></div>
      {entropyStep !== null && <>
        <ol className="dt-entropy-pages" aria-label="ลำดับหน้า Entropy">
          {entropyPages.map((name, i) => <li key={name} aria-current={entropyStep === i + 1 ? 'step' : undefined}>{i + 1}. {name}</li>)}
        </ol>
        <h3 ref={stepHeading} className="dt-entropy-heading" tabIndex={-1}>{entropyPages[entropyStep - 1]} <span>หน้า {entropyStep} จาก {entropyPages.length}</span></h3>
        <Entropy key={entropyStep} step={entropyStep}/>
      </>}
      {Content && <Content/>}
    </article>
    <nav className="lesson-navigation" aria-label="เปลี่ยนหัวข้อ Decision Tree">
      <Link className="button secondary" to={previousPath}><ChevronLeft size={17}/>{entropyStep && entropyStep > 1 ? 'หน้าก่อนหน้า' : previous ? 'หัวข้อก่อนหน้า' : 'แบบทดสอบก่อนเรียน'}</Link>
      <Link className="button primary" to={nextPath}>{entropyStep && entropyStep < 3 ? 'หน้าถัดไป' : entropyStep === 3 ? 'ไปที่ Information Gain' : next ? 'หัวข้อถัดไป' : 'แบบทดสอบหลังเรียน'}<ChevronRight size={17}/></Link>
    </nav>
    <p className="dt-source">อ้างอิง · ใบเนื้อหาวิชาเหมืองข้อมูล เรื่องการจำแนกประเภทข้อมูลด้วยวิธี Decision Tree หน้า 1–18</p>
  </>;
}
