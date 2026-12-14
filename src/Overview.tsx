import { ArrowRight, ChevronDown, CirclePlay } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroGraphic } from './HeroGraphic';
import { Progress, UnitIcon } from './Shell';
import { useCourseHistory, useLearningSession } from './account/LearningSession';
import { unitProgress } from './courseProgress';
import { units, url } from './model';
import type { Topic } from './model';
import './dashboard.css';

function TopicOutline({ topics }: { topics: Topic[] }) {
  return <ul className="dashboard-outline-list">
    {topics.map(({ number, title, children }) => <li key={number}>
      <div className="dashboard-outline-topic"><span>{number}</span><span>{title}</span></div>
      {children && <TopicOutline topics={children}/>}
    </li>)}
  </ul>;
}

function StudentDashboard({ history, standalone = false }: { history: readonly string[]; standalone?: boolean }) {
  const { session } = useLearningSession();
  const outlineId = useId();
  const [expandedUnits, setExpandedUnits] = useState<Record<number, boolean>>({});
  const name = session.status === 'ready' ? session.viewer?.name : undefined;
  const progress = units.map((_, index) => unitProgress(index, history));
  const started = progress.filter(unit => unit.count > 0).length;
  const opened = progress.reduce((total, unit) => total + unit.count, 0);
  const Heading = standalone ? 'h1' : 'h2';

  return <section className="student-dashboard panel" aria-labelledby="student-dashboard-title">
    <header className="dashboard-header">
      <div>
        <Heading id="student-dashboard-title">ความก้าวหน้าการเรียน</Heading>
        {name && <p>ผู้เรียน · {name}</p>}
      </div>
      <dl className="dashboard-summary">
        <div><dt>หน่วยที่เริ่มแล้ว</dt><dd>{started}<span> / {units.length}</span></dd></div>
        <div><dt>หัวข้อที่เปิดแล้ว</dt><dd>{opened}</dd></div>
      </dl>
    </header>
    <ul className="dashboard-units" aria-label="ความก้าวหน้ารายหน่วย">
      {units.map((unit, index) => {
        const { count, total, percent, last } = progress[index];
        const expanded = Boolean(expandedUnits[index]);
        const panelId = `${outlineId}-${index}`;
        return <li className="dashboard-unit" key={unit.title}>
          <div className="dashboard-unit-info">
            <h3>
              <button type="button" className="dashboard-unit-toggle"
                aria-label={`สารบัญหน่วยที่ ${index + 1} ${unit.thai}`} aria-expanded={expanded} aria-controls={panelId}
                onClick={() => setExpandedUnits(previous => ({ ...previous, [index]: !previous[index] }))}>
                <UnitIcon index={index}/>
                <span className="dashboard-unit-copy">
                  <span><b>หน่วยที่ {index + 1}</b> {unit.thai}</span>
                  <span className="dashboard-unit-latest">{last ? `ล่าสุด · ${last.title}` : 'ยังไม่ได้เริ่ม'}</span>
                </span>
                <ChevronDown className="dashboard-unit-chevron" size={16} aria-hidden="true"/>
              </button>
            </h3>
          </div>
          <div className="dashboard-unit-progress">
            <span>เปิดแล้ว <strong>{count}/{total}</strong> หัวข้อ</span>
            <Progress label={`หัวข้อที่เปิดแล้วในหน่วยที่ ${index + 1}`} value={percent}/>
          </div>
          <Link className="dashboard-unit-action" to={last?.path ?? url('lessons', index)}
            aria-label={`${last ? 'เรียนต่อ' : 'เริ่มเรียน'} หน่วยที่ ${index + 1}`}>
            {last ? 'เรียนต่อ' : 'เริ่มเรียน'} <ArrowRight size={17} aria-hidden="true"/>
          </Link>
          <div className="dashboard-unit-outline" id={panelId} hidden={!expanded}>
            <h4>สารบัญ</h4>
            <TopicOutline topics={unit.topics}/>
          </div>
        </li>;
      })}
    </ul>
  </section>;
}

export function Home() {
  const history = useCourseHistory();
  const resume = history.at(-1);
  return <div className="page-flow homepage">
    <section className="hero">
      <HeroGraphic/>
      <div className="hero-copy">
        <span className="hero-kicker">Interactive Learning Platform</span>
        <h1>Data Mining <span>Interactive Learning</span></h1>
        <p>สื่อการเรียนรู้แบบมีปฏิสัมพันธ์สำหรับรายวิชาการทำเหมืองข้อมูล</p>
        <Link className="button hero-cta" to={resume ?? url('lessons', 0)}><CirclePlay size={21}/> {resume ? 'เรียนต่อจากครั้งล่าสุด' : 'เริ่มเรียนรู้เลย'}</Link>
      </div>
    </section>
    <StudentDashboard history={history}/>
  </div>;
}

export function LearningProgress() {
  const history = useCourseHistory();
  return <StudentDashboard history={history} standalone/>;
}
