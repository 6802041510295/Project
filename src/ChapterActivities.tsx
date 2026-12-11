import { useId, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { ChartNoAxesCombined, Clapperboard, ClipboardList, FlaskConical, MessageCircleQuestion, Play, RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import type { ActivityId, QuizMode } from './model';

function ActivityCard({ id, title, english, icon: Icon, children }: { id: ActivityId; title: string; english: string; icon: ComponentType<{ size: number }>; children: ReactNode }) {
  return <section id={`chapter-${id}`} className={`panel chapter-activity ${id}`} aria-labelledby={`title-${id}`}>
    <div className="activity-heading"><span className="activity-icon"><Icon size={22}/></span><div><h2 id={`title-${id}`}>{title}</h2><p>{english}</p></div></div>
    {children}
  </section>;
}

export function InteractiveLabPlaceholder({ clustering }: { clustering: boolean }) {
  const [started, setStarted] = useState(false);
  const [clusters, setClusters] = useState('3');
  const [centroid, setCentroid] = useState('A');

  function reset() {
    setStarted(false);
    setClusters('3');
    setCentroid('A');
  }

  return <ActivityCard id="lab" title={clustering ? 'K-Means Interactive Playground' : 'ทดลองปฏิบัติ'} english={clustering ? 'ทดลองปฏิบัติ · พื้นที่สำหรับตัวจำลอง' : 'Interactive Lab'} icon={FlaskConical}>
    <div className={`lab-layout ${clustering ? 'kmeans-layout' : ''}`}>
      {clustering && <div className="lab-controls"><h3><SlidersHorizontal size={16}/> ตั้งค่าการทดลอง</h3>
        <label>จำนวนกลุ่ม (K)<select value={clusters} onChange={event => { setClusters(event.target.value); setStarted(false); }}><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
        <label>Centroid เริ่มต้น<select value={centroid} onChange={event => { setCentroid(event.target.value); setStarted(false); }}><option value="A">ชุดตำแหน่ง A</option><option value="B">ชุดตำแหน่ง B</option></select></label>
      </div>}
      <div className={`lab-space ${clustering ? 'scatter-space' : ''}`}>
        {clustering && <span className="axis-y" aria-hidden="true">Y</span>}
        <ChartNoAxesCombined size={31}/><strong>{clustering ? 'พื้นที่ Scatter Plot' : 'พื้นที่กราฟหรือระบบจำลอง'}</strong>
        {clustering && <span className="axis-x" aria-hidden="true">X</span>}
      </div>
      <div className="lab-results"><h3>ผลลัพธ์</h3><div role="status">{started ? clustering ? `ตั้งค่าตัวอย่าง K = ${clusters} · Centroid ชุด ${centroid}` : 'เริ่มตัวอย่างการทดลองแล้ว' : 'พื้นที่แสดงผลลัพธ์'}</div></div>
    </div>
    <div className="lab-actions">
      <button type="button" className="button primary" onClick={() => setStarted(true)} disabled={started}><Play size={16}/> {started ? 'เริ่มตัวอย่างแล้ว' : 'Start Experiment'}</button>
      <button type="button" className="button secondary" onClick={reset}><RotateCcw size={16}/> Reset</button>
    </div>
  </ActivityCard>;
}

const choices = ['A', 'B', 'C', 'D'] as const;

export function VideoPlaceholder() {
  const [questionOpen, setQuestionOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const videos = ['วิดีโอภาพรวมบทเรียน', 'วิดีโอทบทวนบทเรียน'];
  const choiceGroup = useId();

  return <ActivityCard id="video" title="วิดีโอประกอบบทเรียน" english="Video Learning" icon={Clapperboard}>
    <div className="video-layout">
      <div className="video-placeholder">
        <span className="video-play-mark" aria-hidden="true"><Play size={27}/></span>
        <strong>พื้นที่สำหรับ{videos[selected]}</strong>
      </div>
      <div className="video-list" role="group" aria-label="รายการวิดีโอ">
        <h3>รายการวิดีโอ</h3>
        {videos.map((title, index) => <button key={title} type="button" aria-pressed={selected === index} onClick={() => { setSelected(index); setQuestionOpen(false); }}><Play size={15}/>{title}</button>)}
      </div>
    </div>
    <div className="video-question">
      <div className="video-question-heading"><span><MessageCircleQuestion size={19}/> คำถามระหว่างรับชม</span>
        <button type="button" className="button secondary" aria-expanded={questionOpen} aria-controls="video-question-preview" onClick={() => setQuestionOpen(!questionOpen)}>{questionOpen ? 'ซ่อนตัวอย่าง' : 'ดูตัวอย่าง'}</button>
      </div>
      {questionOpen && <fieldset id="video-question-preview" className="question-card">
        <legend>พื้นที่สำหรับคำถามระหว่างรับชม</legend>
        <div className="choices">{choices.map(choice => <label key={choice}><input type="radio" name={choiceGroup}/> ตัวเลือก {choice}</label>)}</div>
      </fieldset>}
    </div>
  </ActivityCard>;
}

const quizModes = [
  { id: 'pre', thai: 'ก่อนเรียน', english: 'Pre-test' },
  { id: 'practice', thai: 'ระหว่างเรียน', english: 'Practice' },
  { id: 'post', thai: 'หลังเรียน', english: 'Post-test' },
] as const;
type QuizSession = { answers: Partial<Record<number, typeof choices[number]>>; question: number; submitted: boolean };
const blankQuiz: QuizSession = { answers: {}, question: 0, submitted: false };
const questionCount = 3;

export function QuizPlaceholder({ mode, onModeChange }: { mode: QuizMode; onModeChange: (mode: QuizMode) => void }) {
  const [sessions, setSessions] = useState<Partial<Record<QuizMode, QuizSession>>>({});
  const current = sessions[mode] ?? blankQuiz;
  const count = Object.keys(current.answers).length;
  const last = current.question === questionCount - 1;
  const selectedMode = quizModes.find(item => item.id === mode)!;

  function edit(patch: Partial<QuizSession>) {
    setSessions(previous => ({ ...previous, [mode]: { ...(previous[mode] ?? blankQuiz), ...patch } }));
  }

  return <ActivityCard id="quiz" title="แบบฝึกหัดระหว่างเรียน" english="Practice" icon={ClipboardList}>
    <div className="quiz-progress"><span>{selectedMode.english}</span><b>ตอบแล้ว {count} / {questionCount} ข้อ</b><progress className="progress-bar" aria-label="จำนวนข้อที่ตอบแล้ว" value={count} max={questionCount}/></div>
    {current.submitted ? <div className="quiz-complete" role="status">
      <div className="quiz-score-placeholder"><Trophy size={23}/><div><h3>คะแนน</h3><p>พื้นที่แสดงคะแนน</p></div><strong>— / {questionCount}</strong></div>
      <div className="quiz-review-placeholder"><h3>เฉลยและคำอธิบาย</h3><p>พื้นที่สำหรับแสดงคำตอบและคำอธิบาย</p></div>
      <button type="button" className="button secondary" onClick={() => edit(blankQuiz)}><RotateCcw size={16}/> เริ่มตัวอย่างใหม่</button>
    </div> : <>
      <fieldset className="question-card">
        <legend>ข้อ {current.question + 1} / {questionCount} · พื้นที่สำหรับคำถาม</legend>
        <div className="choices">{choices.map(choice => <label key={choice} className={current.answers[current.question] === choice ? 'chosen' : ''}>
          <input type="radio" name={`quiz-${mode}-${current.question}`} checked={current.answers[current.question] === choice} onChange={() => edit({ answers: { ...current.answers, [current.question]: choice } })}/>
          <span>ตัวเลือก {choice}</span>
        </label>)}</div>
      </fieldset>
      <div className="quiz-actions">
        <button type="button" className="button secondary" disabled={current.question === 0} onClick={() => edit({ question: current.question - 1 })}>Previous</button>
        <button type="button" className="button secondary" disabled={last} onClick={() => edit({ question: current.question + 1 })}>Next</button>
        <button type="button" className="button primary" disabled={count < questionCount} onClick={() => edit({ submitted: true })}>Submit Answers</button>
      </div>
    </>}
  </ActivityCard>;
}
