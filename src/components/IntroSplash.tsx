import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Play, Volume2, VolumeX } from 'lucide-react';

interface IntroSplashProps {
  onComplete: () => void;
}

const INTRO_VIDEO_H264_SRC = '/assets/aistudio/hiverland_intro_h264.mp4';
const INTRO_VIDEO_ORIG_SRC = '/assets/aistudio/lv__20261113204932_b87b819d.mp4';
const HIVERLAND_LOGO_SRC =
  '/assets/aistudio/Geometric_Minimalist_Logo_Featuring_Hexagon_and__H__20261001_180031_0000_01b64167.png';

export const IntroSplash: React.FC<IntroSplashProps> = ({ onComplete }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const exitedRef = useRef(false);
  const [muted, setMuted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [autoplayPaused, setAutoplayPaused] = useState(false);

  const handleEnterApp = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 320);
  }, [onComplete]);

  useEffect(() => {
    const el = videoRef.current;
    if (el && !videoFailed) {
      el.defaultMuted = true;
      el.muted = true;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setAutoplayPaused(true);
        });
      }
    }

    // Safety timer so users are never stalled if a browser blocks autoplay
    const maxSplashTimer = window.setTimeout(() => {
      handleEnterApp();
    }, 9500);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        handleEnterApp();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(maxSplashTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleEnterApp, videoFailed]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (videoRef.current.paused) {
        videoRef.current
          .play()
          .then(() => setAutoplayPaused(false))
          .catch(() => {});
      }
    }
  };

  const handleResumePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current
        .play()
        .then(() => setAutoplayPaused(false))
        .catch(() => handleEnterApp());
    } else {
      handleEnterApp();
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white overflow-hidden transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {!videoFailed ? (
        <video
          ref={videoRef}
          autoPlay
          muted={muted}
          playsInline
          preload="auto"
          onPlaying={() => setAutoplayPaused(false)}
          onEnded={handleEnterApp}
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-contain sm:object-cover"
        >
          <source src={INTRO_VIDEO_H264_SRC} type="video/mp4" />
          <source src={INTRO_VIDEO_ORIG_SRC} type="video/mp4" />
        </video>
      ) : (
        <div className="flex flex-col items-center justify-center space-y-5 p-8 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/30 bg-white p-2 shadow-[0_0_40px_rgba(255,255,255,0.22)]">
            <img
              src={HIVERLAND_LOGO_SRC}
              alt="Hiverland Hexagon Mark"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
            HIVERLAND
          </h1>
          <p className="text-sm text-neutral-300">
            Developed by the Hiverland Team · Founded by Ndugga Sharif
          </p>
        </div>
      )}

      {/* Centered prompt if browser pauses autoplay */}
      {autoplayPaused && !videoFailed && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/65 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-center gap-3 p-4">
            <button
              type="button"
              onClick={handleResumePlay}
              className="liquid-btn rounded-xl px-5 py-3 text-xs font-semibold inline-flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              <span>Play Hiverland Intro</span>
            </button>
            <button
              type="button"
              onClick={handleEnterApp}
              className="liquid-btn-primary rounded-xl px-5 py-3 text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>Enter Hiverland</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Contrast Scrim */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black via-black/80 to-transparent" />

      {/* Bottom Strict Caution + Developer Credit + Liquid Glass Controls */}
      <div className="fixed inset-x-0 bottom-5 z-20 mx-auto max-w-5xl px-4 sm:px-8 space-y-3">
        <div className="glass-surface rounded-xl border border-white/25 bg-black/85 px-4 py-2.5 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-white mt-0.5" />
          <p className="text-[11px] sm:text-xs text-neutral-200 leading-relaxed">
            <strong className="font-semibold text-white">Strict Risk Caution: </strong>
            Hiverland is strictly for educational simulation and skill practice—never financial advice. Trading real markets carries severe risk of rapid capital loss. Never risk funds you cannot afford to lose.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-neutral-200">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/30 bg-white p-0.5 overflow-hidden shrink-0">
              <img
                src={HIVERLAND_LOGO_SRC}
                alt="Hiverland"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <span className="font-display font-bold tracking-wide text-white">
                HIVERLAND
              </span>
              <span className="mx-2 text-neutral-500">·</span>
              <span className="text-neutral-300">
                Developed by the Hiverland Team · Founded by Ndugga Sharif
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!videoFailed && (
              <button
                type="button"
                onClick={toggleSound}
                aria-label={muted ? 'Unmute intro video' : 'Mute intro video'}
                className="liquid-btn rounded-xl px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{muted ? 'Sound Off' : 'Sound On'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleEnterApp}
              className="liquid-btn-primary rounded-xl px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Enter Hiverland</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
