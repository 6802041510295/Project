import { demoRequest } from '../demo';
import { useId, useState } from 'react';
import { LogIn, LogOut, Mail } from 'lucide-react';
import { signOutPath } from './LearningSession';
import type { Viewer } from './learningTypes';

const messages: Record<string, string> = {
  invalid_email: 'ตรวจสอบรูปแบบอีเมลแล้วลองอีกครั้ง',
  try_later: 'ขอลิงก์บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
  invalid_or_expired_link: 'ลิงก์นี้หมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่',
  email_sign_in_unavailable: 'ระบบส่งอีเมลยังไม่พร้อมใช้งาน',
  delivery_unavailable: 'ส่งอีเมลไม่สำเร็จ กรุณารอสักครู่แล้วลองใหม่',
  chatgpt_session_active: 'ออกจากระบบ ChatGPT ในเว็บไซต์นี้ แล้วเปิดลิงก์จากอีเมลอีกครั้ง',
};

async function emailAction(action: 'request' | 'redeem' | 'sign-out', body: object) {
  const response = await demoRequest(`/api/auth/email/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.ok) return null;
  const data = await response.json().catch(() => null);
  return (typeof data?.error === 'string' && messages[data.error]) || 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่';
}

export function EmailSignIn({ enabled, returnTo, initialEmail }: { initialEmail?: string; enabled: boolean; returnTo: string | null }) {
  const emailId = useId();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  return <section className="email-sign-in" aria-label="เข้าสู่ระบบด้วยอีเมล">
    <h3><Mail size={19} aria-hidden="true"/> เข้าสู่ระบบด้วยอีเมล</h3>
    {enabled ? <form onSubmit={async event => {
      event.preventDefault();
      setBusy(true);
      setFeedback('');
      const address = email.trim();
      try {
        const error = await emailAction('request', { email: address, returnTo });
        if (error) setFeedback(error);
        else setSentTo(address);
      } catch {
        setFeedback('เชื่อมต่อไม่ได้ กรุณาลองใหม่');
      } finally {
        setBusy(false);
      }
    }}>
      {sentTo ? <>
        <p role="status">ส่งลิงก์ไปที่ <strong>{sentTo}</strong> แล้วค่ะ เปิดลิงก์ภายใน 15 นาที ถ้าไม่พบให้ลองตรวจจดหมายขยะ</p>
        <button className="button secondary" type="button" onClick={() => setSentTo('')}>ใช้อีเมลอื่นหรือขอลิงก์ใหม่</button>
      </> : <>
        <p>กรอกอีเมล แล้วเปิดลิงก์ยืนยันจากกล่องจดหมาย</p>
        <label htmlFor={emailId}>อีเมล</label>
        <div className="email-sign-in-fields">
          <input id={emailId} type="email" name="email" autoComplete="email" required maxLength={254}
            placeholder="you@gmail.com" value={email} disabled={busy} onChange={event => setEmail(event.target.value)}/>
          <button className="button primary" type="submit" disabled={busy}>{busy ? 'กำลังส่ง…' : 'ส่งลิงก์เข้าสู่ระบบ'}</button>
        </div>
      </>}
      {feedback && <p role="alert">{feedback}</p>}
    </form> : <p>การส่งลิงก์ยืนยันทางอีเมลยังไม่เปิดใช้งาน ระหว่างนี้เข้าสู่ระบบด้วย ChatGPT เพื่อเปิดบทเรียนได้ค่ะ</p>}
  </section>;
}

export function EmailLinkConfirmation({ link, viewer, onCancel }: {
  link: { token: string; email: string };
  viewer: Viewer | null;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  return <section className="panel account-panel">
    <h2>ยืนยันการเข้าสู่ระบบด้วยอีเมล</h2>
    {viewer?.method === 'chatgpt' ? <>
      <p>คุณกำลังใช้บัญชี ChatGPT อยู่ หากต้องการสลับบัญชี ให้ออกจากระบบแล้วเปิดลิงก์จากอีเมลอีกครั้ง</p>
      <div className="account-actions">
        <a className="button primary" href={signOutPath} target="_top">ออกจากระบบ ChatGPT</a>
        <button className="button secondary" type="button" onClick={onCancel}>กลับไปที่บัญชี</button>
      </div>
    </> : <>
      <p>กดยืนยันเพื่อเข้าสู่ระบบด้วยอีเมล <strong>{link.email}</strong></p>
      {feedback && <p role="alert">{feedback}</p>}
      <div className="account-actions">
        <button className="button primary" type="button" disabled={busy} onClick={async () => {
          setBusy(true);
          setFeedback('');
          try {
            const error = await emailAction('redeem', link);
            if (error) setFeedback(error);
            else window.location.reload();
          } catch {
            setFeedback('เชื่อมต่อไม่ได้ กรุณาลองใหม่');
          } finally {
            setBusy(false);
          }
        }}><LogIn size={17} aria-hidden="true"/> {busy ? 'กำลังยืนยัน…' : 'ยืนยันและเข้าสู่ระบบ'}</button>
        <button className="button secondary" type="button" disabled={busy} onClick={onCancel}>กลับหน้าบัญชี</button>
      </div>
    </>}
  </section>;
}

export function EmailSignOut() {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  return <>
    <button className="button secondary" type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      setFeedback('');
      try {
        const error = await emailAction('sign-out', {});
        if (error) setFeedback(error);
        else {
          window.history.replaceState(null, '', '#/login');
          window.location.reload();
        }
      } catch {
        setFeedback('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่');
      } finally {
        setBusy(false);
      }
    }}><LogOut size={17} aria-hidden="true"/> {busy ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}</button>
    {feedback && <p role="alert">{feedback}</p>}
  </>;
}
