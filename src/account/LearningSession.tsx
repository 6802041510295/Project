import { demoRequest } from '../demo';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { DemoLearningEvent, SessionInfo } from './learningTypes';

type Session = { status: 'loading' | 'unavailable' } | ({ status: 'ready' } & SessionInfo);
type Learning = {
  session: Session;
  record: (event: DemoLearningEvent) => void;
  revision: number;
  saveFailed: boolean;
  retrySave: () => Promise<void>;
  retrySession: () => void;
};

const LearningContext = createContext<Learning | null>(null);

export async function learningGet<T>(endpoint: 'session' | 'me' | 'report' | 'course', signal: AbortSignal): Promise<T> {
  const response = await demoRequest(`/api/learning/${endpoint}`, { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Could not load learning records');
  return response.json();
}

export function LearningSession({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [check, setCheck] = useState(0);
  const [revision, setRevision] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const queue = useRef<DemoLearningEvent[]>([]);
  const sending = useRef(false);
  const viewer = session.status === 'ready' ? session.viewer : null;
  const learnerId = viewer?.role === 'student' ? viewer.id : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void learningGet<SessionInfo>('session', controller.signal)
      .then(info => { if (!controller.signal.aborted) setSession({ status: 'ready', ...info }); })
      .catch(() => { if (!controller.signal.aborted) setSession({ status: 'unavailable' }); });
    return () => controller.abort();
  }, [check]);

  const retrySave = useCallback(async () => {
    if (!learnerId || sending.current || !queue.current.length) return;
    sending.current = true;
    try {
      while (queue.current.length) {
        const events = queue.current.slice(0, 20);
        const response = await demoRequest('/api/learning/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ learnerId, events }),
          keepalive: true,
        });
        if (!response.ok) throw new Error('Could not save learning records');
        queue.current.splice(0, events.length);
        setRevision(value => value + 1);
      }
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    } finally {
      sending.current = false;
    }
  }, [learnerId]);

  useEffect(() => {
    window.addEventListener('online', retrySave);
    return () => window.removeEventListener('online', retrySave);
  }, [retrySave]);

  const record = useCallback((event: DemoLearningEvent) => {
    if (!learnerId) return;
    queue.current.push(event);
    void retrySave();
  }, [learnerId, retrySave]);

  return <LearningContext.Provider value={{
    session, record, revision, saveFailed, retrySave,
    retrySession: () => { setSession({ status: 'loading' }); setCheck(value => value + 1); },
  }}>{children}</LearningContext.Provider>;
}

export function useLearningSession() {
  const learning = useContext(LearningContext);
  if (!learning) throw new Error('LearningSession provider is required');
  return learning;
}

export function useCourseHistory() {
  const { session, revision } = useLearningSession();
  const learnerId = session.status === 'ready' ? session.viewer?.id : undefined;
  const [saved, setSaved] = useState<{ learnerId: string; history: string[] }>();
  useEffect(() => {
    if (!learnerId) return;
    const controller = new AbortController();
    void learningGet<{ history: string[] }>('course', controller.signal).then(({ history }) => {
      if (!controller.signal.aborted) setSaved({ learnerId, history });
    }).catch(() => { /* The existing lesson view remains usable when storage is unavailable. */ });
    return () => controller.abort();
  }, [learnerId, revision]);
  return saved && saved.learnerId === learnerId ? saved.history : [];
}

export const signInPath = (returnPath = '/account') => `/signin-with-chatgpt?return_to=${encodeURIComponent(`/#${returnPath}`)}`;
export const signOutPath = '/signout-with-chatgpt?return_to=%2F%23%2Faccount';

export function LearningSaveNotice() {
  const { saveFailed, retrySave } = useLearningSession();
  if (!saveFailed) return null;
  return <div className="panel account-notice" role="status">
    <span>ยังบันทึกความคืบหน้าไม่ได้ ลองบันทึกอีกครั้งก่อนปิดหน้านี้</span>
    <button className="button secondary" type="button" onClick={() => void retrySave()}>ลองบันทึกอีกครั้ง</button>
  </div>;
}
