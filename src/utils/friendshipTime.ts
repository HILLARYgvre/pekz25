import { useState, useEffect } from 'react';

// Anchor: 28 April 2025 (00:00 WITA — Manado)
const FRIENDSHIP_START_MS = new Date('2025-04-28T00:00:00+08:00').getTime();

export interface FriendshipElapsed {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getFriendshipElapsed(nowMs: number = Date.now()): FriendshipElapsed {
  const diff = Math.max(0, nowMs - FRIENDSHIP_START_MS);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
}

export function useFriendshipCounter(): FriendshipElapsed {
  const [elapsed, setElapsed] = useState<FriendshipElapsed>(() => getFriendshipElapsed());

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsed(getFriendshipElapsed());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return elapsed;
}
