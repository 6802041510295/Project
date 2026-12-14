import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import './video-controls.css';

export function VideoSettings({ media, disabled }: { media: RefObject<HTMLVideoElement | null>; disabled: boolean }) {
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    const video = media.current;
    if (!video) return;
    function syncVolume() {
      if (video) { setVolume(video.volume); setMuted(video.muted); }
    }
    function syncRate() { if (video) setRate(video.playbackRate); }
    video.addEventListener('volumechange', syncVolume);
    video.addEventListener('ratechange', syncRate);
    syncVolume();
    syncRate();
    return () => {
      video.removeEventListener('volumechange', syncVolume);
      video.removeEventListener('ratechange', syncRate);
    };
  }, [media]);
  return <div className="lesson-video-settings">
    <button type="button" className="button secondary" aria-label={muted || !volume ? 'เปิดเสียง' : 'ปิดเสียง'} disabled={disabled} onClick={() => {
      const video = media.current;
      if (!video) return;
      if (!video.volume) { video.volume = .5; video.muted = false; }
      else video.muted = !video.muted;
    }}>{muted || !volume ? <VolumeX size={18}/> : <Volume2 size={18}/>}</button>
    <label>ระดับเสียง <input type="range" aria-label="ระดับเสียง" min={0} max={1} step={.01} value={muted ? 0 : volume} disabled={disabled}
      onChange={event => {
        const video = media.current;
        if (video) { video.volume = Number(event.target.value); video.muted = false; }
      }}/></label>
    <label>ความเร็ว <select value={rate} disabled={disabled} onChange={event => {
      if (media.current) media.current.playbackRate = Number(event.target.value);
    }}>{[.5, .75, 1, 1.25, 1.5, 2].map(speed => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
  </div>;
}

export function QuestionDialog({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const timer = window.setTimeout(() => setReady(true), 3000);
    return () => { window.clearTimeout(timer); element?.close(); };
  }, []);
  useEffect(() => { heading.current?.focus(); }, [ready]);
  return <dialog ref={dialog} className="lesson-question-dialog" aria-labelledby="lesson-question-heading" onCancel={event => event.preventDefault()}>
    {ready ? <>
      <p className="lesson-question-number">คำถามข้อที่ {number} · วิดีโอหยุดชั่วคราว</p>
      <h3 id="lesson-question-heading" ref={heading} tabIndex={-1}>{title}</h3>
      {children}
    </> : <div className="lesson-question-intro">
      <p>เตรียมตัว</p>
      <h3 id="lesson-question-heading" ref={heading} tabIndex={-1}>คำถามข้อที่ {number}</h3>
      <span className="lesson-question-timer" aria-hidden="true"/>
    </div>}
  </dialog>;
}

export function VideoQuestionTimes({ items }: { items: { time: number; title: string; done: boolean }[] }) {
  return <section className="lesson-video-timeline" aria-label="ช่วงเวลาคำถามในวิดีโอ">
    <h3>ช่วงเวลาคำถาม</h3>
    <ol>{items.map(({ time, title, done }, index) => <li key={index}>
      <span className="lesson-question-time">{Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, '0')}</span>
      <span>{index + 1}. {title}</span>
      <span className={done ? 'lesson-question-done' : ''}>{done ? '✓ ทำแล้ว' : 'ยังไม่ได้ทำ'}</span>
    </li>)}</ol>
  </section>;
}
