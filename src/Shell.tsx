import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BarChart3, Bell, BookOpen, ChevronDown, ClipboardCheck, Database, GitFork, GraduationCap, House, Menu, PanelLeftClose, PanelLeftOpen, Scan, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { units, url } from './model';
import type { ReadingSection, Route } from './model';
import { TableOfContents } from './ChapterNavigation';
import { CourseArt } from './HeroGraphic';
import { useLearningSession } from './account/LearningSession';

const unitIcons = [Database, BarChart3, GitFork, Scan];

export function UnitIcon({ index }: { index: number }) {
  const Icon = unitIcons[index];
  return <span className={`unit-icon ${units[index].color}`} aria-hidden="true"><Icon size={23} strokeWidth={1.8}/></span>;
}

export function Progress({ label, value = 0 }: { label: string; value?: number }) {
  return <progress className="progress-bar" aria-label={label} value={value} max={100}/>;
}

function UnitMenu({ open, activeUnit, onToggle, onSelect }: { open: boolean; activeUnit?: number; onToggle: () => void; onSelect: () => void }) {
  return <div className="side-unit-menu">
    <button className="side-unit-menu-toggle" type="button" aria-expanded={open} aria-controls="side-units" onClick={onToggle}>
      <BookOpen size={22} aria-hidden="true"/><span>บทเรียนทั้งหมด</span><ChevronDown className="side-unit-chevron" size={17} aria-hidden="true"/>
    </button>
    <ul id="side-units" className="side-units" hidden={!open}>
      {units.map((unit, index) => <li key={unit.title}>
        <Link to={url('lessons', index)} onClick={onSelect} aria-current={activeUnit === index ? 'true' : undefined}>
          <span className="side-unit-heading">หน่วยที่ {index + 1}</span>
          <span className="side-unit-description">{unit.thai}</span>
        </Link>
      </li>)}
    </ul>
  </div>;
}

function GlobalSidebar({ route, unitMenu, onNavigate }: { route: Route; unitMenu: ReactNode; onNavigate: () => void }) {
  return <nav id="unit-nav" className="global-sidebar" aria-label="เมนูด้านข้าง">
    <Link to={url('home')} onClick={onNavigate} aria-current={route.page === 'home' ? 'page' : undefined} title="หน้าหลัก"><House size={22}/><span>หน้าหลัก</span></Link>
    {unitMenu}
    <div className="side-extras">
      <Link to={url('quiz')} onClick={onNavigate} aria-current={route.page === 'quiz' ? 'page' : undefined}>
        <ClipboardCheck size={22} aria-hidden="true"/><span>แบบทดสอบ</span>
      </Link>
    </div>
  </nav>;
}

export function Shell({ route, reading, children }: { route: Route; reading: ReadingSection; children: ReactNode }) {
  const isChapter = route.unit !== undefined;
  const location = useLocation();
  const { session } = useLearningSession();
  const accountLabel = session.status === 'ready' && !session.viewer ? 'เข้าสู่ระบบ' : 'บัญชีการเรียน';
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [unitsOpen, setUnitsOpen] = useState(() => location.state?.openUnits === true);
  const drawerToggle = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!drawer) return;
    sidebar.current?.querySelector<HTMLElement>('a, .side-unit-menu-toggle')?.focus();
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

  const unitMenu = <UnitMenu open={unitsOpen} activeUnit={route.unit} onToggle={() => {
    setUnitsOpen(!unitsOpen || collapsed);
    setCollapsed(false);
  }} onSelect={() => {
    setUnitsOpen(false);
    closeDrawer();
  }}/>;

  return <>
    <a className="skip" href="#page-content" onClick={event => {
      event.preventDefault();
      document.getElementById('page-content')?.focus();
    }}>ข้ามไปที่เนื้อหา</a>
    <header className="topbar">
      <Link to={url('home')} className="brand" onClick={closeDrawer}><CourseArt index={0}/><span><b>Data Mining</b><small>Interactive Learning</small></span></Link>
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
      <aside ref={sidebar} id="sidebar" className={`sidebar${isChapter ? '' : ' sidebar-with-graphic'}${drawer ? ' drawer-open' : ''}`}>
        <div className="side-head">
          <span className="side-label">{isChapter ? 'สารบัญบทเรียน' : 'เมนูการเรียน'}</span>
          <button type="button" className="side-collapse icon-button" aria-controls="unit-nav" aria-expanded={!collapsed} aria-label={collapsed ? 'ขยายแถบด้านข้าง' : 'ยุบแถบด้านข้าง'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}</button>
        </div>
        {isChapter ? <>
          {unitMenu}
          <TableOfContents key={route.unit} route={route} reading={reading} onNavigate={closeDrawer}/>
        </> : <>
          <GlobalSidebar route={route} unitMenu={unitMenu} onNavigate={closeDrawer}/>
          <div className="side-graphic" aria-hidden="true"/>
        </>}
      </aside>
      <main id="page-content" tabIndex={-1} className="page-main min-w-0" inert={drawer}>
        <div className="page-inner">{children}</div>
      </main>
    </div>
  </>;
}
