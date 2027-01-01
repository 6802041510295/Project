import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BookOpen, Image, List } from 'lucide-react';
import { agglomerativePath, bayesPath, classificationUnit, clusteringUnit, decisionTreePath, kmeansPath, knnPath, lessonTopics, neuralPath, units, url } from './model';
import type { ChapterRoute, QuizMode, ReadingSection, Topic } from './model';
import { Progress, UnitIcon } from './Shell';
import { ChapterShortcuts } from './ChapterNavigation';
import { KMeansLesson } from './kmeans/Lesson';
import { InteractiveLabPlaceholder, QuizPlaceholder, VideoPlaceholder } from './ChapterActivities';
import { ClusteringConcepts } from './clustering/Concepts';
import { ClusteringApplications } from './clustering/Applications';
import { ClusteringDistance, ClusteringEvaluation } from './clustering/Measures';
import { AgglomerativeChapter } from './clustering/AgglomerativeChapter';
import { DecisionTreeLesson } from './decisionTree/Lesson';
import { KnnLesson } from './knn/Lesson';
import { BayesLesson } from './bayes/Lesson';
import { NeuralLesson } from './neural/Lesson';
import { Applications, Meaning, Workflow } from './classification/Basics';
import { Evaluation, EvaluationDemo, EvaluationPractice, evaluationDemoPath, evaluationPracticePath } from './classification/Evaluation';
import { coursePath, unitProgress } from './courseProgress';
import { useCourseHistory, useLearningSession } from './account/LearningSession';
import './classification/classification.css';

export function LessonHeader({ index }: { index: number }) {
  const unit = units[index];
  const { percent } = unitProgress(index, useCourseHistory());
  return <header className={`lesson-banner ${unit.color}`}>
    <div className="lesson-banner-inner">
      <div className="lesson-heading"><span className="lesson-number">UNIT {String(index + 1).padStart(2, '0')}</span><h1>{unit.thai}</h1><p>{unit.title}</p></div>
      <div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={index}/></div>
    </div>
    <div className="lesson-banner-bottom">
      <div className="lesson-progress"><span>หัวข้อที่เปิดแล้ว</span><Progress label={`ความคืบหน้าหน่วย ${index + 1}`} value={percent}/><b>{percent}%</b></div>
      <Link className="button secondary" to={url('lessons')}><List size={17}/> กลับหน้ารวมบทเรียน</Link>
    </div>
  </header>;
}

function ClusteringAlgorithms() {
  return <div className="agg-lesson">
    <p>บทเรียนนี้มี 2 อัลกอริทึมสำหรับจัดกลุ่มข้อมูลที่คล้ายกัน เลือกบทเพื่อดูตัวอย่างและลงมือทดลอง</p>
    <div className="agg-grid">
      <article className="agg-panel">
        <h3>4.4.1 K-Means Clustering</h3>
        <p>กำหนดจำนวนกลุ่ม K ก่อน แล้วจัดแต่ละจุดเข้ากลุ่มที่มี Centroid ใกล้ที่สุด คำนวณ Centroid ใหม่และทำซ้ำจนผลคงที่</p>
        <Link className="button secondary" to={kmeansPath()}>เรียน K-Means</Link>
      </article>
      <article className="agg-panel">
        <h3>4.4.2 Agglomerative Clustering</h3>
        <p>เริ่มจากให้แต่ละจุดเป็นหนึ่งกลุ่ม แล้วรวมคู่กลุ่มที่ใกล้ที่สุดทีละรอบ ใช้เดนโดรแกรมเพื่อดูประวัติการรวมและเลือกจำนวนกลุ่มภายหลัง</p>
        <Link className="button secondary" to={agglomerativePath()}>เรียน Agglomerative Clustering</Link>
      </article>
    </div>
  </div>;
}

export function LessonSection({ topic, previous, next, index, activity }: { topic: Topic; previous?: Topic; next?: Topic; index: number; activity?: ChapterRoute['activity'] }) {
  const classificationContent = topic.number === '3.1' ? <Meaning/> : topic.number === '3.2' ? <Applications/>
    : topic.number === '3.3' ? <Workflow/> : topic.number === '3.5' ? <Evaluation/> : undefined;
  const evaluationDemo = topic.number === '3.5' && activity === 'lab';
  const evaluationPractice = topic.number === '3.5' && activity === 'quiz';
  const evaluationActivities = evaluationDemo || evaluationPractice;
  const isClassification = index === classificationUnit;
  const evaluationReadingPath = url('lessons', index, '3.5');
  return <section id="chapter-topic" className={`panel lesson-section${isClassification ? ' classification-lesson' : ''}`} aria-labelledby="topic-title">
    <div className="topic-heading"><span className="topic-index">{topic.number}</span><h2 id="topic-title">{evaluationDemo ? 'สาธิตการประเมินแบบจำลอง' : evaluationPractice ? 'แบบฝึกหัดการประเมินแบบจำลอง' : topic.title}</h2></div>
    {topic.number === '3.5' && <nav className="classification-evaluation-nav" aria-label="การประเมินแบบจำลอง">
      <Link to={evaluationReadingPath} aria-current={!evaluationActivities ? 'page' : undefined}>เนื้อหา</Link>
      <Link to={evaluationDemoPath} aria-current={evaluationDemo ? 'page' : undefined}>สาธิต</Link>
      <Link to={evaluationPracticePath} aria-current={evaluationPractice ? 'page' : undefined}>แบบฝึกหัด</Link>
    </nav>}
    {classificationContent ? <div className="dt-reading">{evaluationDemo ? <EvaluationDemo/> : evaluationPractice ? <EvaluationPractice/> : classificationContent}</div>
      : topic.number === '3.4' ? <div className="dt-reading-grid classification-algorithms">
      <article className="dt-box"><h3>3.4.1 Decision Tree</h3><p>แยกข้อมูลด้วย Entropy และ Information Gain แล้วทดลองสร้างต้นไม้</p>
        <div><Link className="button primary" to={decisionTreePath()}>เรียน Decision Tree</Link></div></article>
      <article className="dt-box"><h3>3.4.2 Naïve Bayes</h3><p>นับ Prior และ Likelihood แล้วคูณคะแนนเพื่อทำนายคลาส</p>
        <div><Link className="button primary" to={bayesPath()}>เรียน Naïve Bayes</Link></div></article>
      <article className="dt-box"><h3>3.4.3 K-NN</h3><p>วัดระยะ เลือกเพื่อนบ้าน แล้วนับเสียงเพื่อทำนายคลาส</p>
        <div><Link className="button primary" to={knnPath()}>เรียน K-NN</Link></div></article>
      <article className="dt-box"><h3>3.4.4 Neural Network</h3><p>ส่งข้อมูลผ่านชั้นซ่อน แล้วเทียบคะแนนกับเกณฑ์ตัดสินคลาส</p>
        <div><Link className="button primary" to={neuralPath()}>เรียน Neural Network</Link></div></article>
    </div> : topic.number === '4.1' ? <ClusteringConcepts/> : topic.number === '4.2' ? <ClusteringApplications/> : topic.number === '4.3' ? <ClusteringDistance/> : topic.number === '4.4' ? <ClusteringAlgorithms/> : topic.number === '4.5' ? <ClusteringEvaluation/> : <div className="lesson-placeholders">
      <div className="theory-placeholder"><BookOpen size={24}/><p>พื้นที่สำหรับเนื้อหาบทเรียน</p></div>
      <div className="illustration-placeholder"><Image size={23}/><p>พื้นที่สำหรับภาพประกอบและกราฟ</p></div>
    </div>}
    <nav className="topic-navigation" aria-label="เปลี่ยนหัวข้อ">
      {evaluationActivities ? <Link className="button secondary" to={evaluationPractice ? evaluationDemoPath : url('lessons', index, topic.number)}>{evaluationPractice ? 'กลับไปดูสาธิต' : 'กลับไปอ่านเนื้อหา'}</Link>
        : previous ? <Link className="button secondary" to={url('lessons', index, previous.number)}>{isClassification ? `ก่อนหน้า · ${previous.title}` : 'หัวข้อก่อนหน้า'}</Link>
        : isClassification ? <Link className="button secondary" to="/quiz/pre/3/classification">แบบทดสอบก่อนเรียน</Link>
        : <button type="button" className="button secondary" disabled>หัวข้อก่อนหน้า</button>}
      {evaluationDemo ? <Link className="button primary" to={evaluationPracticePath}>ไปทำแบบฝึกหัด</Link>
        : evaluationPractice ? <Link className="button primary" to="/quiz/post/3/classification">แบบทดสอบหลังเรียนหน่วยที่ 3</Link>
        : next ? <Link className="button primary" to={url('lessons', index, next.number)}>{isClassification ? `ถัดไป · ${next.title}` : 'หัวข้อถัดไป'}</Link>
        : isClassification ? <Link className="button primary" to={evaluationDemoPath}>เปิดหน้าสาธิต</Link>
        : <button type="button" className="button primary" disabled>หัวข้อถัดไป</button>}
    </nav>
  </section>;
}

export function LessonNavigation({ index }: { index: number }) {
  return <nav className="lesson-navigation" aria-label="เปลี่ยนหน่วยการเรียนรู้">
    {index > 0 ? <Link className="button secondary" to={url('lessons', index - 1)}>Previous Unit</Link> : <button type="button" className="button secondary" disabled>Previous Unit</button>}
    {index < units.length - 1 ? <Link className="button primary" to={url('lessons', index + 1)}>Next Unit</Link> : <button type="button" className="button primary" disabled>Next Unit</button>}
  </nav>;
}

export function Lesson({ route, reading }: { route: ChapterRoute; reading: ReadingSection }) {
  const { unit, topic } = route;
  const navigate = useNavigate();
  const { record } = useLearningSession();
  const redirectToQuiz = route.activity === 'quiz' && route.quizMode !== 'practice';
  const showingChapter = unit !== clusteringUnit || !route.activity || route.kmeansSection || route.agglomerativeSection;
  const visitedPath = showingChapter && !redirectToQuiz ? coursePath(route) : undefined;
  useEffect(() => {
    if (visitedPath) record({ type: 'chapter', path: visitedPath });
  }, [record, visitedPath]);
  if (redirectToQuiz) {
    return <Navigate replace to={route.quizMode === 'post' ? '/quiz/post' : '/quiz/pre'}/>;
  }
  const isClassification = unit === classificationUnit;
  const topics = isClassification ? units[unit].topics : lessonTopics(unit);
  const position = topics.findIndex(item => item.number === topic);
  const changeQuiz = (mode: QuizMode) => navigate(url('lessons', unit, topic, 'quiz', mode), { replace: true });
  const separateTopics = unit === clusteringUnit || isClassification;
  return <div className="lesson-page page-flow">
    <nav aria-label="ตำแหน่งปัจจุบัน" className="breadcrumb">
      <Link to={url('home')}>Home</Link><span aria-hidden="true">/</span>
      <Link to={url('lessons')}>Lessons</Link><span aria-hidden="true">/</span>
      {route.kmeansSection || route.agglomerativeSection || route.decisionTreeSection || route.knnSection || route.bayesSection || route.neuralSection ? <>
        <Link to={url('lessons', unit)}>Unit {unit + 1}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{route.decisionTreeSection ? 'Decision Tree' : route.bayesSection ? 'Naïve Bayes' : route.knnSection ? 'K-NN' : route.neuralSection ? 'Neural Network' : route.agglomerativeSection ? 'Agglomerative Clustering' : 'K-Means Clustering'}</span>
      </> : <span aria-current="page">Unit {unit + 1}</span>}
    </nav>
    {route.decisionTreeSection ? <DecisionTreeLesson section={route.decisionTreeSection}/>
      : route.knnSection ? <KnnLesson section={route.knnSection}/>
      : route.bayesSection ? <BayesLesson section={route.bayesSection}/>
      : route.neuralSection ? <NeuralLesson section={route.neuralSection}/>
      : route.kmeansSection ? <KMeansLesson section={route.kmeansSection}/> : route.agglomerativeSection ? <AgglomerativeChapter section={route.agglomerativeSection}/> : <>
      <LessonHeader index={unit}/>
      {!isClassification && <ChapterShortcuts route={route} reading={reading}/>}
      {(unit !== clusteringUnit || !route.activity) && <LessonSection key={`${topic}:${route.activity ?? ''}`} topic={topics[position]} previous={topics[position - 1]} next={topics[position + 1]} index={unit} activity={route.activity}/>}
      {!separateTopics && <InteractiveLabPlaceholder clustering={false}/>}
      {!isClassification && (!separateTopics || route.activity === 'video') && <VideoPlaceholder/>}
      {!isClassification && (!separateTopics || route.activity === 'quiz') && <QuizPlaceholder mode="practice" onModeChange={changeQuiz}/>}
      {!isClassification && <LessonNavigation index={unit}/>}
    </>}
  </div>;
}
