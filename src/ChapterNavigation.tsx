import { pretest, posttest } from './assessment/pretest';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ClipboardList, FlaskConical, PlaySquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { agglomerativePath, agglomerativeSections, bayesPath, bayesSections, classificationUnit, clusteringUnit, decisionTreePath, decisionTreeSections, kmeansPath, kmeansSections, knnPath, knnSections, neuralPath, neuralSections, units, url } from './model';
import type { ActivityId, ChapterRoute, ReadingSection, Topic } from './model';

const activityLinks = [
  { id: 'lab', name: 'ทดลองปฏิบัติ', icon: FlaskConical },
  { id: 'video', name: 'วิดีโอ', icon: PlaySquare },
  { id: 'quiz', name: 'แบบฝึกหัด', icon: ClipboardList },
] satisfies Array<{ id: ActivityId; name: string; icon: typeof BookOpen }>;

export function TableOfContents({ route, reading, onNavigate }: { route: ChapterRoute; reading: ReadingSection; onNavigate: () => void }) {
  const test = pretest(route) ?? (route.unit === classificationUnit ? { path: '/quiz/pre/3/classification' } : undefined);
  const after = posttest(route) ?? (route.unit === classificationUnit ? { path: '/quiz/post/3/classification' } : undefined);
  const afterLink = after && <Link className="toc-topic pretest-link" to={after.path} onClick={onNavigate}>
    <ClipboardList size={18} aria-hidden="true"/> แบบทดสอบหลังเรียน
  </Link>;
  const before = test && <Link className="toc-topic pretest-link" to={test.path} onClick={onNavigate}>
    <ClipboardList size={18} aria-hidden="true"/> แบบทดสอบก่อนเรียน
  </Link>;
  if (route.decisionTreeSection) {
    return <nav id="unit-nav" className="toc km-side-toc" aria-label="สารบัญ Decision Tree">
      <Link className="toc-topic km-unit-return" to={url('lessons', classificationUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 3</Link>
      {before}
      <ol className="toc-topics">{decisionTreeSections.map(({ id, title }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={route.decisionTreeSection === id ? 'page' : undefined} to={decisionTreePath(id)} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
      {afterLink}
    </nav>;
  }
  if (route.knnSection || route.bayesSection || route.neuralSection) {
    const entries = route.neuralSection ? neuralSections.map(item => ({ ...item, path: neuralPath(item.id) }))
      : route.bayesSection ? bayesSections.map(item => ({ ...item, path: bayesPath(item.id) })) : knnSections.map(item => ({ ...item, path: knnPath(item.id) }));
    const current = route.neuralSection ?? route.bayesSection ?? route.knnSection;
    const chapter = route.neuralSection ? 'Neural Network' : route.bayesSection ? 'Naïve Bayes' : 'K-NN';
    return <nav id="unit-nav" className="toc km-side-toc" aria-label={`สารบัญ ${chapter}`}>
      <Link className="toc-topic km-unit-return" to={url('lessons', classificationUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 3</Link>
      {before}
      <ol className="toc-topics">{entries.map(({ id, title, path }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={current === id ? 'page' : undefined} to={path} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
      {afterLink}
    </nav>;
  }
  if (route.agglomerativeSection) {
    return <nav id="unit-nav" className="toc km-side-toc" aria-label="สารบัญ Agglomerative Clustering">
      <Link className="toc-topic km-unit-return" to={url('lessons', clusteringUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 4</Link>
      {before}
      <ol className="toc-topics">{agglomerativeSections.map(({ id, title }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={route.agglomerativeSection === id ? 'page' : undefined} to={agglomerativePath(id)} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
      {afterLink}
    </nav>;
  }
  if (route.kmeansSection) {
    return <nav id="unit-nav" className="toc km-side-toc" aria-label="สารบัญ K-Means">
      <Link className="toc-topic km-unit-return" to={url('lessons', clusteringUnit)} onClick={onNavigate}><BookOpen size={16}/> หัวข้อทั้งหมดในหน่วยที่ 4</Link>
      {before}
      <ol className="toc-topics">{kmeansSections.map(({ id, title }, i) => <li key={id}>
        <Link className="toc-topic" aria-current={route.kmeansSection === id ? 'page' : undefined} to={kmeansPath(id)} onClick={onNavigate}>
          <span className="toc-number">{String(i + 1).padStart(2, '0')}</span><span>{title}</span>
        </Link>
      </li>)}</ol>
      {afterLink}
    </nav>;
  }
  return <nav id="unit-nav" className="toc" aria-label="สารบัญบทเรียน">
    {before}
    <ul className="toc-topics">{units[route.unit].topics.map(topic => <TopicGroup key={topic.number} topic={topic} route={route} reading={reading} onNavigate={onNavigate}/>)}</ul>
    {afterLink && <><div className="toc-divider"/>{afterLink}</>}
  </nav>;
}

function TopicGroup({ topic, route, reading, onNavigate }: { topic: Topic; route: ChapterRoute; reading: ReadingSection; onNavigate: () => void }) {
  const hasActiveChild = Boolean(topic.children?.some(child => child.number === route.topic));
  const [open, setOpen] = useState(hasActiveChild || (route.unit === clusteringUnit && topic.number === '4.4') ||
    (route.unit === classificationUnit && topic.number === '3.4'));
  useEffect(() => {
    if (hasActiveChild) setOpen(true);
  }, [hasActiveChild, route.topic]);
  const childId = `toc-${topic.number.replaceAll('.', '-')}`;
  const link = (item: Topic) => <Link
    className="toc-topic" to={url('lessons', route.unit, item.number)}
    aria-current={(reading === 'topic' || item.number === '3.5') && item.number === route.topic ? 'location' : undefined} onClick={onNavigate}>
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
      <Icon size={18}/> <span>{name}</span>
    </Link>
  ))}</nav>;
}
