import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, PlayCircle } from 'lucide-react';
import clip from '../assets/agglomerative.mp4';
import { QuestionDialog, VideoQuestionTimes, VideoSettings } from '../VideoControls';
import { clusterName, distance, mergeClusters, points } from './agglomerativeMath';
import { Dendrogram } from './Dendrogram';

const { merges, stages } = mergeClusters('single');
const challenges = [
  { kind: 'pair', at: 54.35, title: 'คู่ไหนควรรวมกลุ่มก่อน?', instruction: 'แตะจุดลูกค้า 2 จุดเพื่อวัดระยะ แล้วเลือกคู่ที่อยู่ใกล้กันที่สุด', hint: 'ลองวัดอีกคู่ เปรียบเทียบความยาวของเส้นกับคู่ที่เลือกไว้', success: 'A กับ B ห่างกัน 2 หน่วย ซึ่งสั้นที่สุด จึงรวมกันก่อน' },
  { kind: 'linkage', at: 110.91, title: 'จากกลุ่ม AB ไปจุด D ทางไหนสั้นที่สุด?', instruction: 'แตะ A หรือ B เพื่อส่งเส้นวัดไปหา D ลองทั้งสองทาง แล้วเลือกทางที่สั้นกว่า', hint: 'Single Linkage ใช้ระยะที่สั้นที่สุดระหว่างสมาชิกของสองกลุ่ม', success: 'B ถึง D ห่าง 9 หน่วย ส่วน A ถึง D ห่าง 11 หน่วย ระยะจาก AB ถึง D จึงเท่ากับ 9' },
  { kind: 'height', at: 152.04, title: 'กลุ่ม AB กับ CD รวมกันที่ระดับเท่าไร?', instruction: 'ดูเส้นแนวนอนที่เชื่อมสองกลุ่ม แล้วเลือกระดับบนแกนตั้ง', hint: 'มองหาเส้นแนวนอนที่เชื่อมกิ่งของ AB และ CD เข้าด้วยกัน', success: 'AB กับ CD เชื่อมกันที่ระดับ 6 ซึ่งเป็นระยะจาก B ถึง C ตามเกณฑ์ Single Linkage' },
  { kind: 'cut', at: 194.50, title: 'เลื่อนเส้นตัดให้ได้ 2 กลุ่ม', instruction: 'เลื่อนแถบเพื่อขยับเส้นประ แล้วนับกิ่งแนวตั้งที่เส้นตัดผ่าน', hint: 'ให้ AB และ CD รวมสมาชิกในกลุ่มของตัวเองแล้ว แต่ทั้งสองกลุ่มยังแยกกัน', success: 'เส้นตัดผ่าน 2 กิ่ง จึงได้กลุ่ม AB และ CD' },
  { kind: 'write', at: 228, title: 'ถ้าตัดเดนโดรแกรมที่ระดับ 2.5 จะได้กี่กลุ่ม?', instruction: 'ดูรูปแล้วพิมพ์จำนวนกลุ่มที่ได้', hint: 'นับเฉพาะกิ่งแนวตั้งที่เส้นประตัดผ่าน แต่ละกิ่งนับเป็นหนึ่งกลุ่ม', success: 'ได้ 3 กลุ่ม ได้แก่ AB, C และ D' },
] as const;

function clock(time: number) {
  return Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');
}

function Challenge({ index, onPass, onContinue }: { index: number; onPass: () => void; onContinue: () => void }) {
  const [selected, setSelected] = useState<number[]>([]);
  const [cut, setCut] = useState(1);
  const [height, setHeight] = useState<number>();
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<'retry' | 'passed' | null>(null);
  const challenge = challenges[index];
  const { kind } = challenge;
  const passed = feedback === 'passed';
  const cutAt = kind === 'write' ? 2.5 : cut;
  const groups = stages[merges.filter(merge => merge.height <= cutAt).length];
  const typedNumber = answer.normalize('NFKC').trim().replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50)).replace(/\s*กลุ่ม$/, '');
  const canCheck = kind === 'write' ? Boolean(answer.trim()) : kind === 'height' ? height !== undefined
    : kind === 'cut' || selected.length === (kind === 'pair' ? 2 : 1);

  const graphPoints = index === 0 ? [0, 1, 2, 3] : [0, 1, 3];
  const position = (i: number) => 9 + (points[i].x - 1) * 82 / 11;
  const measured = index === 1 && selected.length ? [...selected, 3] : selected;
  const [from, to] = measured.length === 2 ? measured.map(position).sort((a, b) => a - b) : [];

  function check() {
    if (!canCheck || passed) return;
    const correct = kind === 'write' ? /^(?:\d+|สาม)$/.test(typedNumber) && (typedNumber === 'สาม' || Number(typedNumber) === groups.length)
      : kind === 'height' ? height === merges.at(-1)?.height
        : kind === 'cut' ? groups.length === 2
          : kind === 'pair' ? selected.includes(merges[0].left[0]) && selected.includes(merges[0].right[0])
            : distance(selected[0], 3) === Math.min(distance(0, 3), distance(1, 3));
    setFeedback(correct ? 'passed' : 'retry');
    if (correct) onPass();
  }

  return <QuestionDialog number={index + 1} title={challenge.title}>
    <form onSubmit={event => { event.preventDefault(); check(); }}>
    <p>{challenge.instruction}</p>
    {kind !== 'pair' && kind !== 'linkage' ? <div className="agg-box agg-game-tree">
      <Dendrogram labels={points.map(point => point.id)} merges={merges} cut={kind === 'height' ? undefined : cutAt} max={7} showTicks/>
      {kind === 'cut' && <label className="agg-cut">ระดับเส้นตัด {cut.toFixed(1)}
        <input type="range" aria-label="ระดับเส้นตัด" min={0} max={7} step={0.1} value={cut} disabled={passed}
          onChange={event => { setCut(Number(event.target.value)); setFeedback(null); }}/>
      </label>}
      {kind === 'height' && <div className="agg-toolbar" role="group" aria-label="เลือกระดับที่รวมกลุ่ม">
        {[2, 3, 6].map(level => <button type="button" className={`button ${height === level ? 'primary' : 'secondary'}`} key={level}
          aria-pressed={height === level} disabled={passed} onClick={() => { setHeight(level); setFeedback(null); }}>ระดับ {level}</button>)}
      </div>}
      {kind === 'write' && <label className="agg-written-answer">จำนวนกลุ่ม
        <input type="text" inputMode="numeric" autoComplete="off" maxLength={16} value={answer} disabled={passed}
          onChange={event => { setAnswer(event.target.value); setFeedback(null); }}/>
      </label>}
      {passed && kind !== 'height' && <div className="agg-groups">กลุ่มที่ได้ {groups.map(group => <span key={clusterName(group)}>{clusterName(group)}</span>)}</div>}
    </div> : <>
      <div className="agg-game-map" role="group" aria-label="เลือกจุดลูกค้า">
        <div className="agg-game-axis" aria-hidden="true"/>
        {index === 1 && <div className="agg-game-group" aria-hidden="true">กลุ่ม AB</div>}
        {from !== undefined && <div key={measured.join('-')} className="agg-game-ruler" style={{left: `${from}%`, width: `${to - from}%`}} aria-hidden="true">
          <b>{distance(measured[0], measured[1])}</b>
        </div>}
        {graphPoints.map(i => {
          const point = points[i];
          return <button key={point.id} type="button" aria-pressed={selected.includes(i)} disabled={passed || (index === 1 && i === 3)}
            className="agg-game-node" style={{left: `${position(i)}%`}}
            onClick={() => {
              setSelected(previous => previous.includes(i) ? previous.filter(item => item !== i) : index === 1 ? [i] : [...previous.slice(-1), i]);
              setFeedback(null);
            }}>
            <strong>{point.id}</strong><span>X = {point.x}</span>
          </button>;
        })}
      </div>
      <p className="agg-game-distance" aria-live="polite">
        {index === 0 && selected.length === 2 ? `ระยะคู่ที่เลือก = ${distance(selected[0], selected[1])} หน่วย`
          : index === 1 && selected.length ? `ระยะ ${points[selected[0]].id} ถึง D = ${distance(selected[0], 3)} หน่วย` : 'ลูกค้าทุกคนมี Y = 2'}
      </p>
    </>}
    {feedback && <p className={passed ? 'agg-game-success' : 'agg-game-retry'} role="status">
      {passed ? <><Check size={17} aria-hidden="true"/> <strong>ผ่านด่าน</strong> {challenge.success}</> : <>ลองอีกครั้ง · {challenge.hint}</>}
    </p>}
    <div className="km-actions">
      {passed ? <button type="button" className="button primary" onClick={onContinue}>เล่นวิดีโอต่อ</button>
        : <button type="submit" className="button primary" disabled={!canCheck}>ตรวจคำตอบ</button>}
    </div>
    </form>
  </QuestionDialog>;
}

export function AgglomerativeVideo() {
  const media = useRef<HTMLVideoElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const locked = useRef<number | null>(null);
  const passed = useRef(new Set<number>());
  const restoreFocus = useRef(false);
  const [active, setActive] = useState<number | null>(null);
  const [completed, setCompleted] = useState(0);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (active === null && restoreFocus.current) {
      restoreFocus.current = false;
      playButton.current?.focus();
    }
  }, [active]);

  function gate(video: HTMLVideoElement) {
    const next = locked.current ?? challenges.findIndex((cue, i) => cue.at <= video.currentTime && !passed.current.has(i));
    if (next === -1) {
      setTime(video.currentTime);
      return false;
    }
    locked.current = next;
    video.pause();
    if (Math.abs(video.currentTime - challenges[next].at) > 0.02) video.currentTime = challenges[next].at;
    setTime(challenges[next].at);
    setActive(next);
    return true;
  }

  function play() {
    const video = media.current;
    if (!video || gate(video)) return;
    if (video.error) video.load();
    void video.play().catch((reason: unknown) => {
      if (locked.current === null && !(reason instanceof DOMException && reason.name === 'AbortError')) setError(true);
    });
  }

  return <div className="agg-video-lesson">
    <div className="agg-player">
      <video ref={media} aria-label="วิดีโอ Agglomerative Clustering พร้อมเสียงพากย์" playsInline preload="metadata" src={clip}
        onLoadedMetadata={({ currentTarget }) => setDuration(Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0)}
        onTimeUpdate={({ currentTarget }) => gate(currentTarget)}
        onSeeking={({ currentTarget }) => gate(currentTarget)}
        onPlay={({ currentTarget }) => { if (!gate(currentTarget)) { setPlaying(true); setError(false); } }}
        onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setError(true)}/>
      {!time && !playing && <button type="button" className="agg-play-cover" aria-label="เล่นวิดีโอ Agglomerative Clustering" onClick={play}>
        <span>Agglomerative</span><span>Clustering</span><PlayCircle aria-hidden="true" strokeWidth={1.5}/>
      </button>}
    </div>
    <div className="km-playback">
      <button ref={playButton} type="button" className="button secondary" disabled={active !== null} onClick={() => playing ? media.current?.pause() : play()}>
        {playing ? <Pause size={17}/> : <Play size={17}/>} {playing ? 'หยุดชั่วคราว' : 'เล่นวิดีโอ'}
      </button>
      <span>{clock(time)} / {duration ? clock(duration) : '—'}</span>
      <input type="range" aria-label="ตำแหน่งวิดีโอ" min={0} max={duration || 1} step={0.05}
        value={time} disabled={!duration || active !== null} onChange={event => {
          const video = media.current;
          if (!video) return;
          video.currentTime = Number(event.target.value);
          gate(video);
        }}/>
    </div>
    <VideoSettings media={media} disabled={active !== null}/>
    <div className="km-answer-progress">
      <span>ผ่านแล้ว {completed}/{challenges.length} ด่าน</span>
      <progress className="progress-bar" aria-label="ความคืบหน้ามินิเกม" max={challenges.length} value={completed}/>
    </div>
    <VideoQuestionTimes items={challenges.map(({ at, title }, i) => ({ time: at, title, done: passed.current.has(i) }))}/>
    {active !== null && <Challenge key={active} index={active} onPass={() => {
      passed.current.add(active);
      setCompleted(passed.current.size);
    }} onContinue={() => {
      if (!passed.current.has(active)) return;
      restoreFocus.current = true;
      locked.current = null;
      setActive(null);
      play();
    }}/>}
    {error && <p role="alert">เล่นวิดีโอไม่ได้ กรุณาลองอีกครั้ง</p>}
  </div>;
}
