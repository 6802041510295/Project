import { useEffect, useState } from 'react';
import { CirclePlay, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clusteringUnit, kmeansPath, kmeansSections, url } from '../model';
import type { KMeansSectionId } from '../model';
import { kmeansArticles } from './Content';
import { KMeansLab, KMeansPracticePage } from './Lab';
import { KMeansVideo } from './Video';
import { Progress, UnitIcon } from '../Shell';
import { useLearningSession } from '../account/LearningSession';

const progressKey = 'dmi:kmeans:visited';

function readVisited(): KMeansSectionId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(progressKey) ?? '[]');
    if (Array.isArray(saved)) {
      return kmeansSections.map(section => section.id)
        .filter(id => saved.includes(id) || (id === 'lab' && saved.includes('example')));
    }
  } catch { /* Progress can still update during this visit. */ }
  return [];
}

export function KMeansLesson({ section }: { section: KMeansSectionId }) {
  const index = kmeansSections.findIndex(item => item.id === section);
  const current = kmeansSections[index];
  const previous = kmeansSections[index - 1];
  const next = kmeansSections[index + 1];
  const [visited, setVisited] = useState(readVisited);
  const { session, record } = useLearningSession();
  const viewed = visited.length + (visited.includes(section) ? 0 : 1);
  const progress = Math.round(viewed * 100 / kmeansSections.length);

  useEffect(() => {
    setVisited(items => items.includes(section) ? items : [...items, section]);
    record({ type: 'visit', section });
  }, [section, record]);

  useEffect(() => {
    try { localStorage.setItem(progressKey, JSON.stringify(visited)); } catch { /* Storage is optional. */ }
  }, [visited]);

  let panel;
  if (section === 'lab') panel = <KMeansLab/>;
  else if (section === 'practice') panel = <KMeansPracticePage number={String(index + 1).padStart(2, '0')} title={current.title}/>;
  else if (section === 'video') panel = <KMeansVideo/>;
  else {
    const Article = kmeansArticles[section];
    panel = <article className="panel lesson-section km-block km-topic-article" aria-labelledby="km-current-title">
      <div className="topic-heading">
        <span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
        <h2 id="km-current-title">{current.title}</h2>
      </div>
      <Article key={section}/>
    </article>;
  }

  return <>
    <header className="lesson-banner km-lesson-banner">
      <div className="lesson-banner-inner">
        <div className="lesson-heading">
          <span className="lesson-number">หน่วยที่ 4 · การจัดกลุ่มข้อมูล</span>
          <h1>K-Means Clustering</h1>
          {section !== 'video' && <Link className="km-video-shortcut" to={kmeansPath('video')}><CirclePlay size={20}/>วิดีโอ</Link>}
        </div>
        <div className="lesson-banner-symbol" aria-hidden="true"><UnitIcon index={clusteringUnit}/></div>
      </div>
      <div className="lesson-banner-bottom">
        <div className="lesson-progress">
          <span>เปิดในอุปกรณ์นี้ {viewed}/{kmeansSections.length} หัวข้อ</span>
          <Progress label="ความคืบหน้า K-Means บนอุปกรณ์นี้" value={progress}/>
          <b>{progress}%</b>
        </div>
        {session.status === 'ready' && session.viewer?.role === 'student' &&
          <Link className="button secondary" to={url('account')}>ดูผลการเรียนของฉัน</Link>}
        <Link className="button secondary" to={url('lessons', clusteringUnit)}>กลับหน่วยที่ 4</Link>
      </div>
    </header>
    {panel}
    <nav className="lesson-navigation km-topic-actions" aria-label="เปลี่ยนหัวข้อ K-Means">
      {previous ? <Link className="button secondary" to={kmeansPath(previous.id)}><ChevronLeft size={17}/> หัวข้อก่อนหน้า</Link> : <button type="button" className="button secondary" disabled><ChevronLeft size={17}/> หัวข้อก่อนหน้า</button>}
      {next ? <Link className="button primary" to={kmeansPath(next.id)}>หัวข้อถัดไป <ChevronRight size={17}/></Link> : <Link className="button primary" to="/quiz/post/4/4.4.1">แบบทดสอบหลังเรียน</Link>}
    </nav>
    <footer className="km-source">อ้างอิง · ใบเนื้อหาแนวคิดการจัดกลุ่มข้อมูลแบบไม่มีผู้สอน หัวข้อ 3–4 หน้า 3–6 ภาควิชาคอมพิวเตอร์ศึกษา มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าพระนครเหนือ</footer>
  </>;
}
