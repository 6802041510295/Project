import { BookOpen, Check, Circle, CirclePlay, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CourseArt, FeatureArt, HeroGraphic, featureIcons } from './HeroGraphic';
import { Progress } from './Shell';
import { units, url } from './model';

function UnitCards({ large = false }: { large?: boolean }) {
  return <ul className={`unit-grid ${large ? 'large-units' : ''}`}>
    {units.map((unit, index) => <li key={unit.title}>
      <article className={`panel unit-card ${unit.color}`}>
        <div className="unit-card-top"><span>Unit 0{index + 1}</span><CourseArt index={index}/></div>
        <h3>{unit.thai}</h3>
        <p className="unit-english">({unit.title})</p>
        <div className="unit-card-progress"><Progress label={`ความก้าวหน้าหน่วย ${index + 1}`}/><b>0%</b></div>
        <Link className="button course-button" to={url('lessons', index)} aria-label={`เข้าสู่บทเรียน ${unit.title}`}>เข้าสู่บทเรียน</Link>
      </article>
    </li>)}
  </ul>;
}

const features = [
  { kind: 'lab', title: 'ทดลองปฏิบัติ', english: 'Interactive Lab', description: 'เปิดพื้นที่ทดลอง K-Means และดูตัวควบคุมตัวอย่าง', unit: 3 },
  { kind: 'video', title: 'วิดีโอการเรียนรู้', english: 'Video Learning', description: 'ดูรูปแบบวิดีโอและคำถามระหว่างรับชม', unit: 0 },
  { kind: 'quiz', title: 'แบบทดสอบ', english: 'Quiz & Practice', description: 'ลองเลือกคำตอบและดูหน้าผลลัพธ์ตัวอย่าง', unit: 0 },
] as const;

function ProgressSummary() {
  return <div className="summary-body">
    <div className="progress-ring" aria-label="ความก้าวหน้ารวม 0 เปอร์เซ็นต์">0%</div>
    <ul>
      <li><Check className="progress-done" size={16}/> เรียนแล้ว 0 หน่วย</li>
      <li><Play className="progress-current" size={16}/> กำลังเรียน 0 หน่วย</li>
      <li><Circle className="progress-wait" size={16}/> รอเรียน {units.length} หน่วย</li>
    </ul>
  </div>;
}

export function Home() {
  return <div className="page-flow homepage">
    <section className="hero">
      <HeroGraphic/>
      <div className="hero-copy">
        <span className="hero-kicker">Interactive Learning Platform</span>
        <h1>Data Mining <span>Interactive Learning</span></h1>
        <p>สื่อการเรียนรู้แบบมีปฏิสัมพันธ์สำหรับรายวิชาการทำเหมืองข้อมูล</p>
        <Link className="button hero-cta" to={url('lessons', 0)}><CirclePlay size={21}/> เริ่มเรียนรู้เลย</Link>
      </div>
    </section>
    <section className="page-section home-section" aria-labelledby="courses-heading">
      <h2 id="courses-heading"><BookOpen size={27}/> บทเรียนทั้งหมด ({units.length} หน่วย)</h2>
      <UnitCards/>
    </section>
    <section className="feature-grid home-section" aria-label="กิจกรรมและความก้าวหน้าการเรียน">
      {features.map(({ kind, title, english, description, unit }) => {
        const Icon = featureIcons[kind];
        return <Link className="panel feature-card" key={kind} to={url('lessons', unit, undefined, kind, kind === 'quiz' ? 'practice' : undefined)}>
          <span className="feature-title"><Icon size={26}/><span><strong>{title}</strong><small>{english}</small></span></span>
          <p>{description}</p><FeatureArt kind={kind}/>
        </Link>;
      })}
      <Link className="panel feature-card summary-card" to={url('progress')}>
        <h2>ความก้าวหน้าการเรียน</h2><ProgressSummary/>
      </Link>
    </section>
  </div>;
}

export function Lessons() {
  return <div className="page-flow">
    <header className="page-heading overview-heading"><h1>บทเรียนทั้งหมด</h1><p>เลือกหน่วยการเรียนรู้จากทั้ง {units.length} หน่วย</p></header>
    <section aria-label="หน่วยการเรียนรู้ทั้งหมด"><UnitCards large/></section>
  </div>;
}

export function LearningProgress() {
  return <div className="page-flow">
    <header className="page-heading overview-heading"><h1>ความก้าวหน้าการเรียน</h1><p>ภาพรวมความก้าวหน้าตัวอย่าง</p></header>
    <section className="panel summary-card progress-page-summary" aria-label="ความก้าวหน้ารวม"><ProgressSummary/></section>
    <section aria-label="ความก้าวหน้ารายหน่วย"><UnitCards large/></section>
  </div>;
}
