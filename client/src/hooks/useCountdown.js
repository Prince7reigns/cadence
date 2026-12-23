import { useCallback, useEffect, useRef, useState } from 'react';

export function useCountdown(initialSeconds) {
  const [duration, setDuration] = useState(initialSeconds);
  const [remaining, setRemaining] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const endsAt = useRef(null);

  useEffect(() => {
    if (!running) return undefined;

    const intervalId = window.setInterval(() => {
      const nextRemaining = Math.max(
        0,
        Math.ceil((endsAt.current - Date.now()) / 1000)
      );
      setRemaining(nextRemaining);
      if (nextRemaining === 0) setRunning(false);
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [running]);

  const start = useCallback(() => {
    const seconds = remaining > 0 ? remaining : duration;
    endsAt.current = Date.now() + seconds * 1000;
    setRemaining(seconds);
    setRunning(true);
  }, [duration, remaining]);

  const pause = useCallback(() => {
    if (endsAt.current) {
      setRemaining(Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000)));
    }
    setRunning(false);
    endsAt.current = null;
  }, []);

  const reset = useCallback((seconds = duration) => {
    endsAt.current = null;
    setRunning(false);
    setDuration(seconds);
    setRemaining(seconds);
  }, [duration]);

  return { duration, remaining, running, start, pause, reset };
}
