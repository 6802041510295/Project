import { useEffect, useRef } from 'react';
import { useLearningSession } from './LearningSession';
import { KMEANS_VIDEO_SECONDS } from './learningTypes';

export function useVideoTracking() {
  const { session, record } = useLearningSession();
  const enabled = session.status === 'ready' && session.viewer?.role === 'student';
  const previous = useRef<number | null>(null);
  const watched = useRef(new Set<number>());

  useEffect(() => () => {
    if (watched.current.size) {
      record({ type: 'video', seconds: [...watched.current], ended: false });
      watched.current.clear();
    }
    previous.current = null;
  }, [record]);

  function flush(ended = false) {
    if (enabled && (watched.current.size || ended)) {
      record({ type: 'video', seconds: [...watched.current], ended });
      watched.current.clear();
    }
  }

  function sample(video: HTMLVideoElement) {
    if (!enabled) return;
    if (video.seeking) { previous.current = null; return; }
    const now = video.currentTime;
    const start = previous.current;
    previous.current = now;
    if (start === null || now < start || now - start > 1.5) return;
    for (let second = Math.floor(start) + 1; second <= Math.min(Math.floor(now), KMEANS_VIDEO_SECONDS); second++) {
      watched.current.add(second);
    }
    if (watched.current.size >= 8) flush();
  }

  return {
    onPlay(video: HTMLVideoElement) { if (enabled) previous.current = video.currentTime; },
    onTimeUpdate(video: HTMLVideoElement) { if (!video.paused) sample(video); },
    onSeeking() { previous.current = null; },
    onPause(video: HTMLVideoElement) {
      if (previous.current !== null) sample(video);
      previous.current = null;
      flush();
    },
    onEnded() { previous.current = null; flush(true); },
  };
}
