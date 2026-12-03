import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface BgCandle {
  x: number;
  open: number;
  close: number;
  high: number;
  low: number;
  bullish: boolean;
}

const BG_CANDLES: BgCandle[] = [
  { x: 40, open: 340, close: 318, high: 306, low: 355, bullish: true },
  { x: 88, open: 318, close: 326, high: 310, low: 338, bullish: false },
  { x: 136, open: 326, close: 296, high: 285, low: 332, bullish: true },
  { x: 184, open: 296, close: 274, high: 262, low: 305, bullish: true },
  { x: 232, open: 274, close: 288, high: 268, low: 298, bullish: false },
  { x: 280, open: 288, close: 256, high: 244, low: 295, bullish: true },
  { x: 328, open: 256, close: 268, high: 248, low: 280, bullish: false },
  { x: 376, open: 268, close: 240, high: 228, low: 274, bullish: true },
  { x: 424, open: 240, close: 224, high: 212, low: 250, bullish: true },
  { x: 472, open: 224, close: 242, high: 218, low: 256, bullish: false },
  { x: 520, open: 242, close: 212, high: 202, low: 249, bullish: true },
  { x: 568, open: 212, close: 196, high: 184, low: 224, bullish: true },
  { x: 616, open: 196, close: 215, high: 190, low: 226, bullish: false },
  { x: 664, open: 215, close: 186, high: 174, low: 222, bullish: true },
  { x: 712, open: 186, close: 172, high: 158, low: 195, bullish: true },
  { x: 760, open: 172, close: 190, high: 165, low: 202, bullish: false },
  { x: 808, open: 190, close: 162, high: 148, low: 196, bullish: true },
  { x: 856, open: 162, close: 145, high: 132, low: 170, bullish: true },
  { x: 904, open: 145, close: 160, high: 138, low: 174, bullish: false },
  { x: 952, open: 160, close: 134, high: 120, low: 168, bullish: true },
  { x: 1000, open: 134, close: 118, high: 106, low: 144, bullish: true },
  { x: 1048, open: 118, close: 136, high: 112, low: 146, bullish: false },
  { x: 1096, open: 136, close: 108, high: 95, low: 142, bullish: true },
  { x: 1144, open: 108, close: 94, high: 82, low: 118, bullish: true },
  { x: 1192, open: 94, close: 112, high: 88, low: 124, bullish: false },
  { x: 1240, open: 112, close: 84, high: 70, low: 120, bullish: true },
  { x: 1288, open: 84, close: 72, high: 58, low: 95, bullish: true },
  { x: 1336, open: 72, close: 88, high: 65, low: 98, bullish: false },
  { x: 1384, open: 88, close: 62, high: 48, low: 96, bullish: true },
];

export const ObsidianMarketBackdrop: React.FC = () => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black"
    >
      {/* Monochrome White/Silver Depth Halos */}
      <div
        className="absolute -top-32 left-[-8%] h-[520px] w-[520px] rounded-full opacity-25 blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 255, 255, 0.16) 0%, transparent 72%)',
        }}
      />
      <div
        className="absolute top-[20%] right-[-10%] h-[540px] w-[540px] rounded-full opacity-20 blur-[150px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 255, 255, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* Slowly Animating Pure Black & White Candlestick Chart */}
      <motion.div
        className="absolute inset-x-0 top-[6%] h-[58vh] opacity-[0.18]"
        animate={
          prefersReduced
            ? undefined
            : {
                x: [0, -28, 0],
                y: [0, 8, 0],
              }
        }
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="bwCurveGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="bwAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d="M 40 345 C 240 305, 420 265, 616 210 C 820 155, 1060 135, 1384 68 L 1384 420 L 40 420 Z"
            fill="url(#bwAreaGrad)"
          />
          <motion.path
            d="M 40 345 C 240 305, 420 265, 616 210 C 820 155, 1060 135, 1384 68"
            fill="none"
            stroke="url(#bwCurveGrad)"
            strokeWidth="2"
            strokeDasharray="10 8"
            animate={
              prefersReduced
                ? undefined
                : { strokeDashoffset: [0, -144] }
            }
            transition={{
              duration: 18,
              repeat: Infinity,
              ease: 'linear',
            }}
          />

          {BG_CANDLES.map((c, idx) => {
            const top = Math.min(c.open, c.close);
            const height = Math.max(8, Math.abs(c.close - c.open));

            return (
              <motion.g
                key={c.x}
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        opacity: [0.45, 0.9, 0.45],
                        y: [0, idx % 2 === 0 ? -4 : 4, 0],
                      }
                }
                transition={{
                  duration: 6 + (idx % 5),
                  delay: (idx % 6) * 0.45,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <line
                  x1={c.x}
                  y1={c.high}
                  x2={c.x}
                  y2={c.low}
                  stroke="#ffffff"
                  strokeOpacity={0.42}
                  strokeWidth="1.5"
                />
                <rect
                  x={c.x - 8}
                  y={top}
                  width={16}
                  height={height}
                  rx="2"
                  fill={c.bullish ? '#ffffff' : '#000000'}
                  fillOpacity={c.bullish ? 0.34 : 0.85}
                  stroke="#ffffff"
                  strokeOpacity={0.62}
                  strokeWidth="1"
                />
              </motion.g>
            );
          })}
        </svg>
      </motion.div>

      {/* Monochrome 3D Perspective Grid */}
      <div className="absolute inset-x-0 bottom-0 h-[48vh] overflow-hidden opacity-40">
        <div className="perspective-grid-plane h-[140%] w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black" />
      </div>
    </div>
  );
};
