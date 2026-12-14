import { demoRequest } from '../demo';
import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Database, Eye, EyeOff, LogIn } from 'lucide-react';
import { EmailSignIn } from './EmailSignIn';
import { signInPath } from './LearningSession';
import { MIN_PASSWORD_LENGTH } from './learningTypes';

const errors: Record<string, string> = {
  verified_email_required: 'กรุณายืนยันตัวตนผ่านลิงก์ในอีเมลอีกครั้ง',
  no_password_account: 'ไม่พบบัญชีที่สมัครด้วยรหัสผ่านสำหรับอีเมลนี้ กรุณาใช้วิธีเข้าสู่ระบบเดิม',
  invalid_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  invalid_email: 'กรุณาตรวจสอบอีเมลอีกครั้ง',
  invalid_name: 'กรอกชื่อและนามสกุลสำหรับบัญชีผู้เรียน',
  password_length: `ใช้รหัสผ่านระหว่าง ${MIN_PASSWORD_LENGTH} ถึง 128 ตัวอักษร`,
  password_common: 'รหัสผ่านนี้เดาง่าย กรุณาเลือกใหม่',
  registration_unavailable: 'สมัครด้วยอีเมลนี้ไม่ได้ หากมีบัญชีอยู่แล้ว ให้เข้าสู่ระบบ',
  password_try_later: 'ลองหลายครั้งเกินไป กรุณารอ 10 นาทีแล้วลองใหม่',
  verified_instructor_required: 'กรุณาเข้าผ่าน ChatGPT ด้วยบัญชีอาจารย์ก่อนตั้งรหัสผ่าน',
};

const googleFeedback: Record<string, string> = {
  unavailable: 'ยังไม่ได้เชื่อมการเข้าสู่ระบบด้วย Google',
  cancelled: 'ยกเลิกการเข้าสู่ระบบด้วย Google แล้ว',
  failed: 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองอีกครั้ง',
};

async function passwordAction(action: 'login' | 'register' | 'instructor' | 'reset', body: object) {
  const response = await demoRequest(`/api/auth/password/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.ok) return '';
  const data = await response.json().catch(() => null);
  return (typeof data?.error === 'string' && errors[data.error]) || 'ดำเนินการไม่สำเร็จ กรุณาลองอีกครั้ง';
}

export function LoginFrame({ title, children }: { title: string; children: ReactNode }) {
  return <main className="login-page" aria-labelledby="login-title">
    <div className="login-stack">
      <div className="login-logo"><Database size={22} aria-hidden="true"/><span>Data Mining <small>Interactive Learning</small></span></div>
      <h1 id="login-title">{title}</h1>
      <div className="login-card">{children}</div>
    </div>
  </main>;
}

function PasswordField({ label, value, onChange, creating, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  creating: boolean;
  disabled: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return <div className="login-field">
    <label htmlFor={id}>{label}</label>
    <div className="login-password">
      <input id={id} type={show ? 'text' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'}
        autoCapitalize="none" spellCheck={false} required minLength={creating ? MIN_PASSWORD_LENGTH : undefined} maxLength={256} disabled={disabled}
        value={value} onChange={event => onChange(event.target.value)} />
      <button type="button" title={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'} aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
        aria-controls={id} onClick={() => setShow(!show)}>{show ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/> }<span>{show ? 'ซ่อน' : 'ดูรหัส'}</span></button>
    </div>
  </div>;
}

export function PasswordSignIn({ currentName, emailSignIn, googleSignIn, chatGptSignIn, googleError, returnTo }: {
  currentName?: string;
  emailSignIn: boolean;
  googleSignIn: boolean;
  chatGptSignIn: boolean;
  googleError: string | null;
  returnTo: string | null;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(() => googleFeedback[googleError ?? ''] ?? '');
  const googleStart = '/api/auth/google/start' + (returnTo ? `?${new URLSearchParams({ returnTo })}` : '');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating && password !== confirmation) { setFeedback('รหัสผ่านทั้งสองช่องไม่ตรงกัน'); return; }
    setFeedback('');
    setBusy(true);
    try {
      const message = await passwordAction(creating ? 'register' : 'login', { email, password, name });
      if (message) setFeedback(message);
      else {
        window.history.replaceState(null, '', '#' + (returnTo || '/home'));
        window.location.reload();
      }
    } catch {
      setFeedback('บันทึกไม่ได้ กรุณาเปิดผ่าน HTTPS หรือ localhost และอนุญาตให้เบราว์เซอร์เก็บข้อมูล');
    } finally {
      setBusy(false);
    }
  }

  const title = creating ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
  return <LoginFrame title={title}>
    {creating && <p className="login-note">บัญชีและคะแนนเก็บในเบราว์เซอร์นี้เท่านั้น ใช้อีเมลเป็นชื่อเข้าใช้โดยไม่มีการส่งอีเมลยืนยัน</p>}
    <form className="login-form" onSubmit={submit} aria-label={title}>
      {creating && <label className="login-field">ชื่อและนามสกุล
        <input autoComplete="name" required maxLength={100} value={name} disabled={busy} onChange={event => setName(event.target.value)}/>
      </label>}
      <label className="login-field">อีเมล
        <input type="email" placeholder="learner@example.com" autoComplete="username" required maxLength={254}
          value={email} disabled={busy} onChange={event => setEmail(event.target.value)}/>
      </label>
      <PasswordField key={title} label="รหัสผ่าน" value={password} onChange={setPassword} creating={creating} disabled={busy}/>
      {creating && <>
        <PasswordField label="ยืนยันรหัสผ่าน" value={confirmation} onChange={setConfirmation} creating disabled={busy}/>
        <p className="login-note">ใช้รหัสผ่านอย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร ห้ามใช้รหัสเดียวกับอีเมลหรือบริการอื่น</p>
      </>}
      {feedback && <p className="login-error" role="alert">{feedback}</p>}
      <button className="button primary login-submit" type="submit" disabled={busy}>{busy ? 'กำลังดำเนินการ…' : title}</button>
    </form>
    {!creating && <details className="login-alternatives">
      <summary>ลืมรหัสผ่าน?</summary>
      <p className="login-note">กดรูปตาเพื่อดูรหัสที่กรอกหรือที่เบราว์เซอร์กรอกให้</p>
      {emailSignIn ? <>
        <p>ผู้เรียนที่สมัครด้วยรหัสผ่าน ให้ขอลิงก์ด้วยอีเมลเดิม เปิดลิงก์แล้วกดยืนยัน จากนั้นเลือก “ตั้งรหัสผ่านใหม่” ในหน้าบัญชี</p>
        <EmailSignIn key={email} enabled returnTo={null} initialEmail={email}/>
      </> : <p>บัญชีนี้ใช้ได้ในเบราว์เซอร์เดิมเท่านั้น ระบบไม่รองรับการกู้รหัสผ่านทางอีเมล</p>}
      {chatGptSignIn && <p>อาจารย์สามารถเข้าผ่าน ChatGPT แล้วตั้งรหัสผ่านในหน้าบัญชี</p>}
    </details>}
    <p className="login-switch">
      {creating ? 'มีบัญชีแล้ว' : 'ยังไม่มีบัญชี'} <button type="button" disabled={busy} onClick={() => {
        setCreating(!creating); setPassword(''); setConfirmation(''); setFeedback('');
      }}>{creating ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</button>
    </p>
    {currentName && <a className="button secondary" href="#/home">เข้าเรียนต่อในชื่อ {currentName}</a>}
  </LoginFrame>;
}

export function AccountPassword({ reset = false }: { reset?: boolean }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; success?: boolean }>();
  return <details className="panel account-panel instructor-password">
    <summary>{reset ? 'ตั้งรหัสผ่านใหม่' : 'ตั้งรหัสผ่านสำหรับบัญชีอาจารย์'}</summary>
    <form className="login-form" onSubmit={async event => {
      event.preventDefault();
      if (password !== confirmation) { setFeedback({ message: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' }); return; }
      setBusy(true);
      setFeedback(undefined);
      try {
        const message = await passwordAction(reset ? 'reset' : 'instructor', { password });
        setFeedback({ message: message || (reset ? 'บันทึกแล้ว กรุณาออกจากระบบแล้วเข้าสู่ระบบด้วยรหัสใหม่เพื่อดูผลการเรียนเดิม' : 'บันทึกรหัสผ่านอาจารย์แล้ว'), success: !message });
        if (!message) { setPassword(''); setConfirmation(''); }
      } catch {
        setFeedback({ message: 'บันทึกไม่ได้ กรุณาเปิดผ่าน HTTPS หรือ localhost และอนุญาตให้เบราว์เซอร์เก็บข้อมูล' });
      } finally {
        setBusy(false);
      }
    }}>
      <PasswordField label="รหัสผ่านใหม่" value={password} onChange={setPassword} creating disabled={busy}/>
      <PasswordField label="ยืนยันรหัสผ่านใหม่" value={confirmation} onChange={setConfirmation} creating disabled={busy}/>
      <p className="login-note">ใช้รหัสผ่านอย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร</p>
      {feedback && <p role={feedback.success ? 'status' : 'alert'}>{feedback.message}</p>}
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่าน'}</button>
    </form>
  </details>;
}
