import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLearningSession } from '../account/LearningSession';
import { useVideoTracking } from '../account/useVideoTracking';
import { CircleCheck, CirclePlay, CircleX, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import lessonVideo from '../assets/kmeans-clustering-thai.mp4';
import lessonPoster from '../assets/kmeans-video-cover.webp';
import { dueCue, getCues, videoQuestions } from './videoQuestions';
import type { Cue } from './videoQuestions';
import { KMEANS_VIDEO_CUE_TIMES as lessonCueTimes } from '../account/learningTypes';

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

const percentageFormat = new Intl.NumberFormat('th-TH', { style: 'percent', maximumFractionDigits: 1 });

function VideoScore({ cues, answers, onRestart }: {
  cues: Cue[];
  answers: Record<number, number>;
  onRestart: () => void;
}) {
  const section = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: 'start' });
  }, []);

  const results = cues.map(({ index }) => {
    const question = videoQuestions[index];
    const choice: number | undefined = answers[index];
    return { index, question, choice, correct: choice === question.answer };
  });
  const correct = results.filter(item => item.correct).length;
  const incorrect = results.filter(item => item.choice !== undefined && !item.correct).length;
  const percentage = percentageFormat.format(results.length ? correct / results.length : 0);

  return <section className="km-video-result" aria-labelledby="km-video-score-title" ref={section}>
    <header className="km-score-header">
      <Trophy size={22} aria-hidden="true"/>
      <h3 id="km-video-score-title" tabIndex={-1} ref={heading}>สรุปคะแนนหลังรับชม</h3>
    </header>
    <div className="km-score-overview">
      <div className="km-score-total">
        <span>คะแนนรอบนี้</span>
        <strong>{correct} / {results.length} คะแนน</strong>
        <span className="km-score-percent">{percentage}</span>
      </div>
      <div className="km-score-count km-score-correct"><CircleCheck size={18} aria-hidden="true"/><span>ตอบถูก</span><strong>{correct} ข้อ</strong></div>
      <div className="km-score-count km-score-incorrect"><CircleX size={18} aria-hidden="true"/><span>ตอบผิด</span><strong>{incorrect} ข้อ</strong></div>
    </div>
    {results.length > 0 && <details className="km-score-review">
      <summary>ทบทวนคำตอบทั้ง {results.length} ข้อ</summary>
      <ol>
        {results.map(({ index, question, choice, correct }, number) => <li key={index}>
          <div className="km-score-question">
            <h4>ข้อ {number + 1} · {question.prompt}</h4>
            <span className={correct ? 'km-score-correct' : choice === undefined ? '' : 'km-score-incorrect'}>
              {choice === undefined ? 'ยังไม่ได้ตอบ' : correct ? 'ถูก' : 'ผิด'}
            </span>
          </div>
          {choice !== undefined && <p><strong>คำตอบของคุณ</strong> {question.options[choice]}</p>}
          {!correct && <p><strong>คำตอบที่ถูก</strong> {question.options[question.answer]}</p>}
          <p>{question.explanation}</p>
        </li>)}
      </ol>
    </details>}
    <button className="button secondary" type="button" onClick={onRestart}>
      <RotateCcw size={16} aria-hidden="true"/> เริ่มใหม่
    </button>
  </section>;
}

export function KMeansVideo() {
  const { session } = useLearningSession();
  return <section className="panel chapter-activity km-block" id="chapter-video" aria-labelledby="km-video-title">
    <header className="km-lab-heading"><CirclePlay size={25}/><div><h2 id="km-video-title">วิดีโอ</h2><p>จัดกลุ่มลูกค้า 6 คนจากจำนวนครั้งที่ส่ง SMS และใช้โทรศัพท์</p></div></header>
    {session.status === 'ready' && !session.viewer && <p className="account-save-hint"><Link to="/account">เข้าสู่ระบบ</Link> เพื่อบันทึกความคืบหน้าและคะแนนในคลิปนี้</p>}
    <VideoSession/>
  </section>;
}

function VideoSession() {
  const { record } = useLearningSession();
  const tracking = useVideoTracking();
  const media = useRef<HTMLVideoElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const locked = useRef(false);
  const answerLog = useRef<Record<number, number>>({});
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [active, setActive] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [duration, setDuration] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const cues = getCues(lessonCueTimes, duration);
  const [error, setError] = useState('');
  const question = active === null ? null : videoQuestions[active];
  const response = active === null ? undefined : answers[active];
  const total = duration ? cues.length : lessonCueTimes.length;
  const answered = Object.keys(answers).length;

  useEffect(() => { if (active !== null) heading.current?.focus({ preventScroll: true }); }, [active]);

  function reset() {
    locked.current = false;
    answerLog.current = {};
    setAnswers({});
    setFinished(false);
    setActive(null);
    setTime(0);
    const video = media.current;
    if (video) {
      video.pause();
      if (video.readyState !== 0) video.currentTime = 0;
    }
  }

  function gate(video: HTMLVideoElement) {
    if (locked.current) return true;
    const next = dueCue(cues, answerLog.current, video.currentTime);
    if (!next) return false;
    locked.current = true;
    video.pause();
    if (video.currentTime !== next.time) video.currentTime = next.time;
    setTime(next.time);
    setActive(next.index);
    return true;
  }

  function play() {
    const video = media.current;
    if (!video || gate(video)) return;
    if (video.error) video.load();
    setError('');
    void video.play().catch(() => {
      if (!locked.current && video.paused && !video.seeking) setError('เล่นวิดีโอไม่ได้ ลองกดเล่นอีกครั้ง');
    });
  }

  function respond(choice: number) {
    if (active === null || answerLog.current[active] !== undefined) return;
    answerLog.current = { ...answerLog.current, [active]: choice };
    setAnswers(answerLog.current);
    record({ type: 'answer', question: active, choice });
  }

  function continueLesson() {
    if (active === null || answerLog.current[active] === undefined) return;
    locked.current = false;
    setActive(null);
    play();
  }

  return <>
    <div className="km-video-frame" aria-label="พื้นที่เล่นวิดีโอ">
      <video src={lessonVideo} ref={media} poster={lessonPoster}
        preload="metadata" playsInline aria-label="วิดีโอ K-Means การใช้งานโทรศัพท์ของลูกค้า 6 คน"
        onLoadedMetadata={event => {
          setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0);
          setError('');
        }}
        onError={() => setError('โหลดวิดีโอไม่สำเร็จ ลองกดเล่นวิดีโออีกครั้ง')}
        onTimeUpdate={event => {
          tracking.onTimeUpdate(event.currentTarget);
          if (!gate(event.currentTarget)) { const t=event.currentTarget.currentTime; setTime(t); setFurthest(old=>Math.max(old,t)); }
        }}
        onSeeking={event => {
          tracking.onSeeking();
          if (!gate(event.currentTarget)) { const t=event.currentTarget.currentTime; setTime(t); setFurthest(old=>Math.max(old,t)); }
        }}
        onPlay={event => {
          if (gate(event.currentTarget)) event.currentTarget.pause();
          else { tracking.onPlay(event.currentTarget); setPlaying(true); setError(''); }
        }}
        onPause={event => { tracking.onPause(event.currentTarget); setPlaying(false); }}
        onEnded={event => {
          if (!gate(event.currentTarget)) { tracking.onEnded(); setPlaying(false); setFinished(true); }
        }}
      />
      {!playing && !time && !finished && active === null && <button type="button" className="km-cover-play" aria-label="เล่นวิดีโอ K-Means" onClick={() => { playButton.current?.focus({preventScroll:true}); play(); }}>
        <CirclePlay strokeWidth={1.5} aria-hidden="true"/>
      </button>}
      {question && active !== null && <div className="km-video-shade">
        <section className="km-question-overlay" aria-labelledby="km-overlay-title">
          <p className="km-small">คำถามระหว่างรับชม · {clock(time)} · {response === undefined ? answered + 1 : answered}/{total}</p>
          <h3 id="km-overlay-title" tabIndex={-1} ref={heading}>{question.prompt}</h3>
          <div className="km-video-options" role="group" aria-label="ตัวเลือกคำตอบ">
            {question.options.map((option, i) => <button type="button" key={option} disabled={response !== undefined} aria-pressed={response === i}
              className={response === undefined ? '' : question.answer === i ? 'km-chosen-correct' : response === i ? 'km-chosen-wrong' : ''} onClick={() => respond(i)}>{option}</button>)}
          </div>
          {response !== undefined && <p className="km-feedback" role="status"><strong>{response === question.answer ? 'ตอบถูกค่ะ' : `ยังไม่ถูก · คำตอบที่ถูกคือ ${question.options[question.answer]}`}</strong><br/>{question.explanation}</p>}
          <div className="km-actions">
            <button type="button" className="button primary" disabled={response === undefined} onClick={continueLesson}>เรียนต่อ</button>
          </div>
        </section>
      </div>}
    </div>
    <div className="km-playback">
      <button type="button" className="button secondary" ref={playButton} disabled={active !== null} onClick={() => {
        if (playing) media.current?.pause();
        else if (finished) { reset(); play(); }
        else play();
      }}>{playing ? <Pause size={17}/> : <Play size={17}/>} {playing ? 'หยุดชั่วคราว' : 'เล่นวิดีโอ'}</button>
      <span aria-hidden="true">{clock(time)} / {duration ? clock(duration) : '—'}</span>
      <input type="range" aria-label="ตำแหน่งวิดีโอ" min={0} max={duration || 1} step={.05} value={time} disabled={!duration || active !== null}
        onChange={event => { if (media.current) { setFinished(false); media.current.currentTime = Number(event.target.value); } }}/>
    </div>
    <details className="km-chapter-list">
      <summary>ย้อนดูวิธีคำนวณทีละคน</summary>
      {['อ่านพิกัด','รอบ 1','รอบ 2'].map((label,r)=>{
        const start=[12,60,186][r], span=[6,15,13][r];
        return <div key={label}><strong>{label}</strong>
          {Array.from('ABCDEF').map((id,i)=>{
            const at=start+i*span;
            return <button type="button" key={id} disabled={!duration || active!==null || at>furthest}
              onClick={()=>{if(media.current){setFinished(false); media.current.currentTime=at; play();}}}>{id} · {clock(at)}</button>
          })}
        </div>
      })}
    </details>
    <div className="km-answer-progress">
      <span>ตอบแล้ว {answered}/{total} คำถาม</span>
      <progress className="progress-bar" aria-label="ความคืบหน้าการตอบคำถามวิดีโอ" max={total || 1} value={answered}/>
    </div>
    {finished && <VideoScore cues={cues} answers={answers} onRestart={() => {
      reset();
      playButton.current?.focus();
    }}/>}
    {error && <p className="km-feedback" role="alert">{error}</p>}
  </>;
}
