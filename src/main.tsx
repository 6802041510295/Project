import { pretest, usePretest } from './assessment/pretest';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'motion/react';
import { Shell } from './Shell';
import { Home, LearningProgress } from './Overview';
import { Account } from './account/Account';
import { LearningSaveNotice, LearningSession, useLearningSession } from './account/LearningSession';
import { accountPath, signInReturnPath } from './account/lessonAccess';
import { LoginFrame, PasswordSignIn } from './account/PasswordSignIn';
import { Assessment } from './assessment/Assessment';
import { activityIds, clusteringUnit, routeFromPath } from './model';
import type { ReadingSection } from './model';
import '@fontsource/prompt/latin-400.css';
import '@fontsource/prompt/latin-500.css';
import '@fontsource/prompt/latin-600.css';
import '@fontsource/prompt/latin-700.css';
import '@fontsource/prompt/thai-400.css';
import '@fontsource/prompt/thai-500.css';
import '@fontsource/prompt/thai-600.css';
import '@fontsource/prompt/thai-700.css';
import './styles.css';
import './kmeans/kmeans.css';

function App() {
  const location = useLocation();
  const route = useMemo(() => routeFromPath(location.pathname), [location.pathname]);
  const { session, retrySession } = useLearningSession();
  const test = route.unit !== undefined ? pretest(route) : undefined;
  const learner = session.status === 'ready' && session.viewer?.role === 'student' ? session.viewer.id : undefined;
  const before = usePretest(test?.api, learner);
  const canReadLesson = before.status === 'done' && session.status === 'ready' && Boolean(session.viewer);
  const openLesson = route.unit !== undefined && canReadLesson;
  const isClassificationChapter = route.unit !== undefined && Boolean(route.decisionTreeSection || route.knnSection || route.bayesSection || route.neuralSection);
  const [lessonModule, setLessonModule] = useState<typeof import('./Lesson')>();
  const [lessonFailed, setLessonFailed] = useState(false);
  const [reading, setReading] = useState<ReadingSection>('topic');
  const previousUnit = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!openLesson || lessonModule) return;
    let active = true;
    void import('./Lesson')
      .then(module => { if (active) setLessonModule(module); })
      .catch(() => { if (active) setLessonFailed(true); });
    return () => { active = false; };
  }, [openLesson, lessonModule]);

  useLayoutEffect(() => {
    const inChapter = route.unit !== undefined;
    if (inChapter && (!openLesson || !lessonModule)) return;
    const behavior = inChapter && previousUnit.current === route.unit && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant';
    const activity = inChapter ? route.activity : undefined;
    if (route.unit === clusteringUnit && activity === 'lab' && !route.agglomerativeSection) {
      document.getElementById('chapter-lab')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else if (route.unit === clusteringUnit || isClassificationChapter) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (activity) document.getElementById(`chapter-${activity}`)?.scrollIntoView({ block: 'start', behavior });
    else if (behavior === 'smooth') document.getElementById('chapter-topic')?.scrollIntoView({ block: 'start', behavior });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    setReading(activity ?? 'topic');
    previousUnit.current = route.unit;
  }, [route, location.key, openLesson, lessonModule, isClassificationChapter]);

  useEffect(() => {
    if (!openLesson || route.unit === clusteringUnit || isClassificationChapter) return;
    let pending = 0;
    function syncReading() {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        let section: ReadingSection = 'topic';
        for (const id of activityIds) {
          const box = document.getElementById(`chapter-${id}`);
          if (box && box.getBoundingClientRect().top <= 133) section = id;
        }
        const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        setReading(atEnd ? 'quiz' : section);
      });
    }
    window.addEventListener('scroll', syncReading, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncReading);
      cancelAnimationFrame(pending);
    };
  }, [route.unit, openLesson, isClassificationChapter]);

  if (session.status !== 'ready') {
    return <LoginFrame title="เข้าสู่ระบบ">
      {session.status === 'loading' ? <p role="status">กำลังตรวจสอบการเข้าสู่ระบบ…</p> :
        <div className="login-form" role="status">
          <p>ตรวจสอบการเข้าสู่ระบบไม่ได้</p>
          <button className="button secondary" type="button" onClick={retrySession}>ลองใหม่</button>
        </div>}
    </LoginFrame>;
  }
  if (location.pathname === '/' || location.pathname === '/login') {
    return <PasswordSignIn emailSignIn={session.emailSignIn && session.viewer?.method !== 'chatgpt'}
      googleSignIn={session.googleSignIn} chatGptSignIn={session.chatGptSignIn ?? true}
      currentName={session.viewer?.name} googleError={null} returnTo="/home"/>;
  }
  if (!session.viewer) {
    return route.page === 'account' ? <Account/> :
      <Navigate to={accountPath(signInReturnPath(location.pathname) ?? '/home')} replace/>;
  }

  let page;
  if (route.unit !== undefined) {
    if (before.status === 'required' && test) return <Navigate replace to={test.path} state={{lesson: location.pathname}}/>;
    if (before.status === 'loading') page = <div className="panel account-panel" role="status">กำลังตรวจผลแบบทดสอบ…</div>;
    else if (before.status === 'error') page = <div className="panel account-panel" role="alert">ตรวจผลแบบทดสอบไม่ได้ <button className="button secondary" onClick={before.retry}>ลองอีกครั้ง</button></div>;
    else if (lessonModule) page = <lessonModule.Lesson route={route} reading={reading}/>;
    else if (lessonFailed) page = <div className="panel account-panel" role="status">
      เปิดบทเรียนไม่ได้ <button className="button secondary" type="button" onClick={() => window.location.reload()}>โหลดหน้าใหม่</button>
    </div>;
    else page = <div className="panel account-panel" role="status">กำลังโหลดบทเรียน…</div>;
  }
  else if (route.page === 'home') page = <Home/>;
  else if (route.page === 'progress') page = <LearningProgress/>;
  else if (route.page === 'account') page = <Account/>;
  else if (route.page === 'quiz') page = <Assessment path={location.pathname}/>;
  else return <Navigate to="/home" state={{ openUnits: true }} replace/>;
  return <Shell route={route} reading={reading}>
    <motion.div key={route.unit ?? route.page} initial={{ opacity: .55 }} animate={{ opacity: 1 }} transition={{ duration: .24 }}><LearningSaveNotice/>{page}</motion.div>
  </Shell>;
}

createRoot(document.getElementById('root')!).render(<HashRouter><MotionConfig reducedMotion="user"><LearningSession><App/></LearningSession></MotionConfig></HashRouter>);
