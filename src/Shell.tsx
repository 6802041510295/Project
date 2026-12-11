import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BarChart3, Bell, BookOpen, ChevronDown, CirclePlay, ClipboardCheck, Database, FlaskConical, GitFork, GraduationCap, House, Menu, PanelLeftClose, PanelLeftOpen, Scan, ShoppingCart, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { units, url } from './model';
import type { ReadingSection, Route } from './model';
import { TableOfContents } from './ChapterNavigation';
import { CourseArt } from './HeroGraphic';
import { useLearningSession } from './account/LearningSession';

const unitIcons = [Database, BarChart3, GitFork, Scan, ShoppingCart];

export function UnitIcon({ index }: { index: number }) {
  const Icon = unitIcons[index];
  return <span className={`unit-icon ${units[index].color}`} aria-hidden="true"><Icon size={23} strokeWidth={1.8}/></span>;
}

export function Progress({ label, value = 0 }: { label: string; value?: number }) {
  return <progress className="progress-bar" aria-label={label} value={value} max={100}/>;
}

const activities = [
  { id: 'lab', name: 'ทดลองปฏิบัติ', icon: FlaskConical, unit: 3 },
  { id: 'video', name: 'วิดีโอการเรียนรู้', icon: CirclePlay, unit: 0 },
  { id: 'quiz', name: 'แบบทดสอบ', icon: ClipboardCheck, unit: 0 },
] as const;

function ActivityLinks({ route, reading, onNavigate }: { route: Route; reading: ReadingSection; onNavigate?: () => void }) {
  return activities.map(({ id, name, icon: Icon, unit }) => (
    <Link key={id} to={id === 'quiz' ? url('quiz') : url('lessons', route.unit ?? unit, route.unit === undefined ? undefined : route.topic, id)} onClick={onNavigate}
      aria-current={id === 'quiz' ? route.page === 'quiz' ? 'page' : undefined : route.unit !== undefined && reading === id ? 'location' : undefined}>
      <Icon size={22}/><span>{name}</span>
    </Link>
  ));
}

function TopNavigation({ route, reading }: { route: Route; reading: ReadingSection }) {
  return <nav aria-label="เมนูหลัก" className="top-nav">
    <Link to={url('home')} aria-current={route.page === 'home' ? 'page' : undefined}><House size={22}/><span>หน้าแรก</span></Link>
    <Link to={url('lessons')} aria-current={route.page === 'lessons' && reading === 'topic' ? 'page' : undefined}><BookOpen size={22}/><span>บทเรียน</span></Link>
    <ActivityLinks route={route} reading={reading}/>
  </nav>;
}

function GlobalSidebar({ route, reading, onNavigate }: { route: Route; reading: ReadingSection; onNavigate: () => void }) {
  const [unitsOpen, setUnitsOpen] = useState(true);
  return <nav id="unit-nav" className="global-sidebar" aria-label="เมนูด้านข้าง">
    <Link to={url('home')} onClick={onNavigate} aria-current={route.page === 'home' ? 'page' : undefined} title="หน้าหลัก"><House size={22}/><span>หน้าหลัก</span></Link>
    <div className="side-lessons">
      <Link to={url('lessons')} onClick={onNavigate} aria-current={route.page === 'lessons' ? 'page' : undefined} title="บทเรียนทั้งหมด"><BookOpen size={22}/><span>บทเรียนทั้งหมด</span></Link>
      <button className="side-unit-toggle" type="button" aria-label={unitsOpen ? 'ซ่อนรายชื่อบทเรียน' : 'แสดงรายชื่อบทเรียน'} aria-expanded={unitsOpen} aria-controls="side-units" onClick={() => setUnitsOpen(!unitsOpen)}><ChevronDown size={17}/></button>
    </div>
    <ul id="side-units" className="side-units" hidden={!unitsOpen}>
      {units.map((unit, index) => <li key={unit.title}>
        <Link to={url('lessons', index)} onClick={onNavigate}><span>หน่วยที่ {index + 1}</span><span>{unit.thai}</span></Link>
      </li>)}
    </ul>
    <div className="side-extras">
      <ActivityLinks route={route} reading={reading} onNavigate={onNavigate}/>
      <Link to={url('progress')} onClick={onNavigate} aria-current={route.page === 'progress' ? 'page' : undefined} title="ความก้าวหน้าการเรียน"><BarChart3 size={22}/><span>ความก้าวหน้าการเรียน</span></Link>
    </div>
  </nav>;
}

export function Shell({ route, reading, children }: { route: Route; reading: ReadingSection; children: ReactNode }) {
  const isChapter = route.unit !== undefined;
  const { session } = useLearningSession();
  const accountLabel = session.status === 'ready' && !session.viewer ? 'เข้าสู่ระบบ' : 'บัญชีการเรียน';
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const drawerToggle = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!drawer) return;
    sidebar.current?.querySelector('a')?.focus();
    function close(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setDrawer(false);
      drawerToggle.current?.focus();
    }
    const mobile = window.matchMedia('(max-width: 800px)');
    const closeOnDesktop = () => { if (!mobile.matches) setDrawer(false); };
    mobile.addEventListener('change', closeOnDesktop);
    window.addEventListener('keydown', close);
    return () => {
      mobile.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('keydown', close);
    };
  }, [drawer]);

  const closeDrawer = () => {
    if (drawer) requestAnimationFrame(() => document.getElementById('page-content')?.focus({ preventScroll: true }));
    setDrawer(false);
  };

  return <>
    <a className="skip" href="#page-content" onClick={event => {
      event.preventDefault();
      document.getElementById('page-content')?.focus();
    }}>ข้ามไปที่เนื้อหา</a>
    <header className="topbar">
      <Link to={url('home')} className="brand" onClick={closeDrawer}><CourseArt index={0}/><span><b>Data Mining</b><small>Interactive Learning</small></span></Link>
      <TopNavigation route={route} reading={reading}/>
      <div className="top-actions">
        <details className="top-popover">
          <summary className="notification" aria-label="การแจ้งเตือน"><Bell size={22}/></summary>
          <div className="top-popover-content">ยังไม่มีการแจ้งเตือน</div>
        </details>
        <Link className="profile account-profile" to={url('account')} onClick={closeDrawer}
          aria-label={accountLabel} title={accountLabel} aria-current={route.page === 'account' ? 'page' : undefined}>
          <GraduationCap size={22} aria-hidden="true"/><span aria-hidden="true">{accountLabel}</span>
        </Link>
        <button ref={drawerToggle} type="button" className="menu-toggle icon-button" aria-expanded={drawer} aria-controls="sidebar" aria-label={drawer ? 'ปิดเมนู' : isChapter ? 'เปิดสารบัญ' : 'เปิดเมนู'} onClick={() => setDrawer(!drawer)}>{drawer ? <X size={22}/> : <Menu size={22}/>}</button>
      </div>
    </header>
    <div className={`workspace ${collapsed ? 'sidebar-collapsed' : ''} ${isChapter ? 'chapter-workspace' : ''}`}>
      {drawer && <button type="button" className="drawer-overlay" tabIndex={-1} aria-label="ปิดเมนูบทเรียน" onClick={() => { setDrawer(false); drawerToggle.current?.focus(); }}/>}
      <aside ref={sidebar} id="sidebar" className={`sidebar ${drawer ? 'drawer-open' : ''}`}>
        <div className="side-head">
          <span className="side-label">{isChapter ? 'สารบัญบทเรียน' : 'เมนูการเรียน'}</span>
          <button type="button" className="side-collapse icon-button" aria-controls="unit-nav" aria-expanded={!collapsed} aria-label={collapsed ? 'ขยายแถบด้านข้าง' : 'ยุบแถบด้านข้าง'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}</button>
        </div>
        {isChapter ? <>
          <Link className="side-back" to={url('lessons')} onClick={closeDrawer} title="บทเรียนทั้งหมด"><BookOpen size={22}/><span>บทเรียนทั้งหมด</span></Link>
          <TableOfContents key={route.unit} route={route} reading={reading} onNavigate={closeDrawer}/>
        </> : <>
          <GlobalSidebar route={route} reading={reading} onNavigate={closeDrawer}/>
          <div className="side-graphic" aria-hidden="true"/>
        </>}
      </aside>
      <main id="page-content" tabIndex={-1} className="page-main min-w-0" inert={drawer}>
        <div className="page-inner">{children}</div>
      </main>
    </div>
  </>;
}
