import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ClipboardList, FlaskConical, PlaySquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { agglomerativePath, agglomerativeSections, clusteringUnit, kmeansPath, kmeansSections, units, url } from './model';
import type { ActivityId, ChapterRoute, QuizMode, ReadingSection, Topic } from './model';

const activityLinks = [
  { id: 'lab', name: 'ทดลองปฏิบัติ', english: 'Interactive Lab', icon: FlaskConical },
  { id: 'video', name: 'วิดีโอประกอบบทเรียน', english: 'Video Learning', icon: PlaySquare },
  { id: 'quiz', name: 'แบบฝึกหัด', english: 'Practice Quiz', icon: ClipboardList, mode: 'practice' },
] satisfies Array<{ id: ActivityId; name: string; english: string; icon: typeof BookOpen; mode?: QuizMode }>;

export function TableOfContents({ route, reading, onNavigate }: { route: ChapterRoute; reading: ReadingSection; onNavigate: () => void }) {
  if (route.agglomerativeSection) {
    return <nav id="unit-nav" className="toc km-side-toc" aria-label="สารบัญ Agglomerative Clustering">
      <Link className="toc-topic km-unit-return" to={url('lessons', clusteringUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 4</Link>
      <ol className="toc-topics">{agglomerativeSections.map(({ id, title }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={route.agglomerativeSection === id ? 'page' : undefined} to={agglomerativePath(id)} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
    </nav>;
  }
  if (route.kmeansSection) {
    return <nav id="unit-nav" className="toc km-side-toc" aria-label="สารบัญ K-Means">
      <Link className="toc-topic km-unit-return" to={url('lessons', clusteringUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 4</Link>
      <ol className="toc-topics">{kmeansSections.map(({ id, title }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={route.kmeansSection === id ? 'page' : undefined} to={kmeansPath(id)} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
    </nav>;
  }
  return <nav id="unit-nav" className="toc" aria-label="สารบัญบทเรียน">
    <ul className="toc-topics">{units[route.unit].topics.map(topic => <TopicGroup key={topic.number} topic={topic} route={route} reading={reading} onNavigate={onNavigate}/>)}</ul>
    <div className="toc-divider"/>
    <ul className="toc-activities">{activityLinks.map(({ id, name, english, icon: Icon, mode }) => <li key={mode ?? id}>
      <Link className={`toc-activity ${id}`} to={url('lessons', route.unit, route.topic, id, mode)} aria-current={reading === id && (!mode || mode === (route.quizMode ?? 'pre')) ? 'location' : undefined} onClick={onNavigate}>
        <span className="toc-icon"><Icon size={17}/></span><span><b>{name}</b><small>{english}</small></span>
      </Link>
    </li>)}</ul>
  </nav>;
}

function TopicGroup({ topic, route, reading, onNavigate }: { topic: Topic; route: ChapterRoute; reading: ReadingSection; onNavigate: () => void }) {
  const hasActiveChild = Boolean(topic.children?.some(child => child.number === route.topic));
  const [open, setOpen] = useState(hasActiveChild || (route.unit === clusteringUnit && topic.number === '4.4'));
  useEffect(() => {
    if (hasActiveChild) setOpen(true);
  }, [hasActiveChild, route.topic]);
  const childId = `toc-${topic.number.replaceAll('.', '-')}`;
  const link = (item: Topic) => <Link
    className="toc-topic" to={url('lessons', route.unit, item.number)}
    aria-current={reading === 'topic' && item.number === route.topic ? 'location' : undefined} onClick={onNavigate}>
    <span className="toc-number">{item.number}</span><span>{item.title}</span>
  </Link>;
  return <li>
    <div className={`toc-row ${reading === 'topic' && hasActiveChild ? 'active-child' : ''}`}>
      {link(topic)}
      {topic.children && <button type="button" className="toc-toggle" aria-label={`${open ? 'ยุบ' : 'ขยาย'} ${topic.title}`} aria-expanded={open} aria-controls={childId}
        onClick={() => setOpen(!open)}><ChevronDown size={16}/></button>}
    </div>
    {topic.children && <ul id={childId} className="toc-children" hidden={!open}>{topic.children.map(child => <li key={child.number}>{link(child)}</li>)}</ul>}
  </li>;
}

export function ChapterShortcuts({ route, reading }: { route: ChapterRoute; reading: ReadingSection }) {
  const links = [{ id: 'topic', name: 'บทเรียน', icon: BookOpen }, ...activityLinks] as const;
  return <nav className="chapter-shortcuts" aria-label="ส่วนต่าง ๆ ภายในบทเรียน">{links.map(({ id, name, icon: Icon }) => (
    <Link key={id} className={id} to={url('lessons', route.unit, route.topic, id === 'topic' ? undefined : id, id === 'quiz' ? 'practice' : undefined)} aria-current={reading === id ? 'location' : undefined}>
      <Icon size={18}/> <span>{id === 'video' ? 'วิดีโอ' : name}</span>
    </Link>
  ))}</nav>;
}
