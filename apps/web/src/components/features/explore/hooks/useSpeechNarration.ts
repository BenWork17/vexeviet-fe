'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeechNarrationState {
  isPlaying: boolean;
  progress: number;
  elapsedSeconds: number;
  estimatedDurationSeconds: number;
  mode: 'speech' | 'visual-fallback';
  isSupported: boolean;
  toggle: (text: string) => void;
  stop: () => void;
}

function estimateReadingSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Vietnamese speech cadence ~2.4 words/sec, bounded to [12s, 90s]
  return Math.max(12, Math.min(90, Math.round(words / 2.4)));
}

/**
 * Plays Vietnamese narration via Web Speech API when available,
 * with a synchronized visual progress fallback so playback controls
 * always work reliably even in headless or TTS-less browsers.
 */
export function useSpeechNarration(resetKey?: string): SpeechNarrationState {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [estimatedDurationSeconds, setEstimatedDurationSeconds] = useState(30);
  const [mode, setMode] = useState<'speech' | 'visual-fallback'>('speech');
  const [isSupported, setIsSupported] = useState(false);

  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const activeDurationRef = useRef<number>(30);

  useEffect(() => {
    setIsSupported(
      typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof window.SpeechSynthesisUtterance !== 'undefined',
    );
  }, []);

  const clearProgressTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clearProgressTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel exceptions
      }
    }
    setIsPlaying(false);
    setProgress(0);
    setElapsedSeconds(0);
  }, [clearProgressTimer]);

  useEffect(() => {
    stop();
  }, [resetKey, stop]);

  useEffect(() => {
    return () => {
      clearProgressTimer();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, [clearProgressTimer]);

  const startProgressTicker = useCallback(
    (durationSec: number, autoCompleteOnTimer: boolean) => {
      clearProgressTimer();
      startedAtRef.current = Date.now();
      activeDurationRef.current = durationSec;
      setEstimatedDurationSeconds(durationSec);
      setElapsedSeconds(0);
      setProgress(2);

      timerRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        const pct = Math.min(100, Math.round((elapsed / activeDurationRef.current) * 100));
        setElapsedSeconds(Math.min(activeDurationRef.current, Math.floor(elapsed)));
        setProgress(pct);

        if (autoCompleteOnTimer && elapsed >= activeDurationRef.current) {
          clearProgressTimer();
          setIsPlaying(false);
          setProgress(100);
        }
      }, 250);
    },
    [clearProgressTimer],
  );

  const toggle = useCallback(
    (text: string) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      if (isPlaying) {
        stop();
        return;
      }

      const durationSec = estimateReadingSeconds(cleanText);
      setIsPlaying(true);

      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        typeof window.SpeechSynthesisUtterance !== 'undefined'
      ) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new window.SpeechSynthesisUtterance(cleanText);
          utterance.lang = 'vi-VN';
          utterance.rate = 1.0;

          const voices = window.speechSynthesis.getVoices?.() ?? [];
          const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
          if (viVoice) {
            utterance.voice = viVoice;
          }

          utterance.onend = () => {
            clearProgressTimer();
            setProgress(100);
            setElapsedSeconds(durationSec);
            setIsPlaying(false);
          };

          utterance.onerror = () => {
            // Fall back smoothly to visual caption pacing if speech engine is unavailable
            setMode('visual-fallback');
            startProgressTicker(durationSec, true);
          };

          setMode('speech');
          startProgressTicker(durationSec, false);
          window.speechSynthesis.speak(utterance);
          return;
        } catch {
          // Fallback below
        }
      }

      setMode('visual-fallback');
      startProgressTicker(durationSec, true);
    },
    [clearProgressTimer, isPlaying, startProgressTicker, stop],
  );

  return {
    isPlaying,
    progress,
    elapsedSeconds,
    estimatedDurationSeconds,
    mode,
    isSupported,
    toggle,
    stop,
  };
}

export function formatAudioClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
