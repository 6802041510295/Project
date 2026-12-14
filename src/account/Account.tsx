import { useEffect, useState } from 'react';
import { BookOpen, CirclePlay, ClipboardCheck, GraduationCap, LogOut, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { kmeansPath, kmeansSections } from '../model';
import { accountPath, signInReturnPath } from './lessonAccess';
import { learningGet, signOutPath, useLearningSession } from './LearningSession';
import { KMEANS_VIDEO_CUE_TIMES, KMEANS_VIDEO_SECONDS } from './learningTypes';
import type { LearnerSummary, LearningSummary, Viewer } from './learningTypes';
import { EmailLinkConfirmation, EmailSignOut } from './EmailSignIn';
import { AccountPassword, LoginFrame, PasswordSignIn } from './PasswordSignIn';
import './account.css';

const dateFormatter = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok',
});
const questionCount = KMEANS_VIDEO_CUE_TIMES.length;

function date(value: string) {
  return dateFormatter.format(new Date(value));
}

function videoStatus(progress: LearningSummary) {
  if (progress.ended && progress.watched >= KMEANS_VIDEO_SECONDS - 2) return 'ดูจบแล้ว';
  return progress.watched > 0 ? 'กำลังรับชม' : 'ยังไม่ได้เริ่มดู';
}

function watchPercent(progress: LearningSummary) {
  return videoStatus(progress) === 'ดูจบแล้ว' ? 100 : Math.min(99, Math.floor(progress.watched * 100 / KMEANS_VIDEO_SECONDS));
}

export function Account() {
  const { session } = useLearningSession();
  const { search } = useLocation();
  const returnTo = signInReturnPath(new URLSearchParams(search).get('returnTo'));
  const navigate = useNavigate();
  const [emailLink, setEmailLink] = useState<{ token: string; email: string } | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(search);
    const token = query.get('email-token');
    if (token === null) return;
    setEmailLink({ token, email: query.get('email-address') ?? '' });
    void navigate(accountPath(returnTo), { replace: true });
  }, [navigate, returnTo, search]);
  const viewer = session.status === 'ready' ? session.viewer : null;
  useEffect(() => {
    if (!returnTo || !viewer || emailLink || new URLSearchParams(search).has('email-token')) return;
    void navigate(returnTo, { replace: true });
  }, [emailLink, navigate, returnTo, search, viewer]);
  if (session.status !== 'ready') return null;
  if (emailLink) {
    const confirmation = <EmailLinkConfirmation key={emailLink.token} link={emailLink} viewer={viewer} onCancel={() => setEmailLink(null)}/>;
    return viewer ? confirmation : <LoginFrame title="เข้าสู่ระบบ">{confirmation}</LoginFrame>;
  }
  if (!viewer) return <PasswordSignIn emailSignIn={session.emailSignIn} googleSignIn={session.googleSignIn}
    chatGptSignIn={session.chatGptSignIn ?? true} googleError={new URLSearchParams(search).get('googleError')} returnTo={returnTo}/>;
  const title = viewer.role === 'instructor' ? 'ภาพรวมการเรียนของนักศึกษา' : 'ผลการเรียนของฉัน';
  return <div className="page-flow account-page">
    <header className="lesson-banner km-lesson-banner">
      <div className="lesson-banner-inner">
        <div className="lesson-heading">
          <span className="lesson-number">Data Mining Interactive Learning</span>
          <h1>{title}</h1>
          <p>{viewer.role === 'instructor' ? 'อาจารย์' : 'นักศึกษา'} · {viewer.name}</p>
        </div>
        <span className="account-banner-icon" aria-hidden="true"><GraduationCap size={33}/></span>
      </div>
    </header>
    <SignedIn key={viewer.id} viewer={viewer}/>
  </div>;
}

function SignedIn({ viewer }: { viewer: Viewer }) {
  return <>
    {viewer.method === 'email' && viewer.role === 'student' && <AccountPassword reset/>}
    {viewer.role === 'instructor' ? <InstructorReport/> : <StudentProgress/>}
    {viewer.role === 'instructor' && viewer.method === 'chatgpt' && <AccountPassword/>}
    <div className="account-actions">
      <Link className="button primary" to={kmeansPath()}>เปิดบทเรียน K-Means</Link>
      {viewer.method !== 'chatgpt' ? <EmailSignOut/>
        : <a className="button secondary" href={signOutPath} target="_top"><LogOut size={17} aria-hidden="true"/> ออกจากระบบ</a>}
    </div>
  </>;
}

function useLearningData<T>(endpoint: 'me' | 'report') {
  const { revision } = useLearningSession();
  const [data, setData] = useState<T>();
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void learningGet<T>(endpoint, controller.signal)
      .then(value => { if (!controller.signal.aborted) { setData(value); setError(false); } })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [endpoint, refresh, revision]);
  return { data, error, retry: () => { setError(false); setRefresh(value => value + 1); } };
}

function ReportStatus({ failed, retry }: { failed: boolean; retry: () => void }) {
  return <div className="panel account-panel" role="status">{failed ? <>โหลดข้อมูลไม่ได้ <button className="button secondary" type="button" onClick={retry}>ลองใหม่</button></> : 'กำลังโหลดผลการเรียน…'}</div>;
}

function StudentProgress() {
  const { data, error, retry } = useLearningData<{ progress: LearningSummary | null }>('me');
  if (!data || error) return <ReportStatus failed={error} retry={retry}/>;
  const { progress } = data;
  if (!progress) return <section className="panel account-panel">
    <h2>ยังไม่มีข้อมูลการเรียน</h2><p>เมื่อเปิดหัวข้อ K-Means ครั้งแรก ระบบจะเริ่มบันทึกการเข้าเรียนของคุณ</p>
  </section>;
  return <section className="panel account-panel" aria-labelledby="my-learning-title">
    <h2 id="my-learning-title">บทเรียน K-Means Clustering</h2>
    <div className="account-stats">
      <div><BookOpen size={19} aria-hidden="true"/><span>หัวข้อที่เปิด</span><strong>{progress.sections}/{kmeansSections.length}</strong></div>
      <div><CirclePlay size={19} aria-hidden="true"/><span>ความคืบหน้าวิดีโอ</span><strong>{watchPercent(progress)}%</strong><small>{videoStatus(progress)}</small></div>
      <div><ClipboardCheck size={19} aria-hidden="true"/><span>คะแนนคำถามในวิดีโอ</span><strong>{progress.score}/{questionCount}</strong><small>ตอบแล้ว {progress.answered} ข้อ</small></div>
    </div>
    <p className="account-caption">เข้าเรียนล่าสุด {date(progress.lastSeenAt)} · คะแนนนับคำตอบครั้งแรกของแต่ละข้อ</p>
  </section>;
}

function InstructorReport() {
  const { data, error, retry } = useLearningData<{ learners: LearnerSummary[] }>('report');
  if (!data || error) return <ReportStatus failed={error} retry={retry}/>;
  const { learners } = data;
  const completed = learners.filter(item => videoStatus(item) === 'ดูจบแล้ว').length;
  const answered = learners.filter(item => item.answered === questionCount).length;
  return <section className="panel account-panel" aria-labelledby="instructor-report-title">
    <div className="account-heading">
      <h2 id="instructor-report-title">การเข้าเรียน K-Means Clustering</h2>
      <button className="button secondary" type="button" onClick={retry}>อัปเดตข้อมูล</button>
    </div>
    <div className="account-stats">
      <div><Users size={19} aria-hidden="true"/><span>นักศึกษาที่เข้าเรียน</span><strong>{learners.length}</strong></div>
      <div><CirclePlay size={19} aria-hidden="true"/><span>ดูวิดีโอจบ</span><strong>{completed}</strong></div>
      <div><ClipboardCheck size={19} aria-hidden="true"/><span>ตอบครบ {questionCount} ข้อ</span><strong>{answered}</strong></div>
    </div>
    {learners.length === 0 ? <p>ข้อมูลจะปรากฏเมื่อนักศึกษาเข้าสู่ระบบและเปิดบทเรียน K-Means</p> :
      <div className="account-table-wrap" tabIndex={0} role="region" aria-label="ตารางการเข้าเรียนของนักศึกษา">
        <table>
          <thead><tr><th scope="col">นักศึกษา</th><th scope="col">เข้าเรียนครั้งแรก</th><th scope="col">เข้าเรียนล่าสุด</th><th scope="col">หัวข้อที่เปิด</th><th scope="col">วิดีโอ</th><th scope="col">คำถามที่ตอบ</th><th scope="col">คะแนน</th></tr></thead>
          <tbody>{learners.map(item => <tr key={item.id}>
            <th scope="row">{item.name}{item.name !== item.email && <small>{item.email}</small>}
              {!item.emailVerified && <small>อีเมลยังไม่ได้ยืนยัน</small>}</th>
            <td>{date(item.firstSeenAt)}</td><td>{date(item.lastSeenAt)}</td>
            <td>{item.sections}/{kmeansSections.length}</td>
            <td>{watchPercent(item)}%<small>{videoStatus(item)}</small></td>
            <td>{item.answered}/{questionCount}</td><td>{item.score}/{questionCount}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    <p className="account-caption">ความคืบหน้าวิดีโอนับจากช่วงที่เล่นจริง คะแนนนับคำตอบครั้งแรกของแต่ละข้อ</p>
  </section>;
}
