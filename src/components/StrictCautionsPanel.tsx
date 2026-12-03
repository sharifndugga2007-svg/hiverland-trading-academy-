import React from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { TactileGlassCard } from './TactileGlassCard';

const STRICT_CAUTIONS = [
  {
    code: '01',
    title: 'Educational Simulation Only',
    detail:
      'Every chart, AI coaching prompt, live room setup, and demo trade in Hiverland is strictly educational. Nothing constitutes licensed financial, investment, or brokerage advice.',
  },
  {
    code: '02',
    title: 'Severe Capital Loss Caution',
    detail:
      'Leveraged markets (FX, Indices, Commodities, Crypto) can wipe out an account faster than expected. Never deposit rent, emergency savings, or borrowed capital into a live broker.',
  },
  {
    code: '03',
    title: 'Mandatory Stop-Loss & 1% Cap',
    detail:
      'Never open a position without a predefined stop-loss. Risking more than 1.0% per setup or widening stops during drawdown turns manageable losses into account ruin.',
  },
  {
    code: '04',
    title: 'Demo vs. Real Execution Gap',
    detail:
      'Real markets involve variable spreads, news-event slippage, overnight financing fees, and emotional stress that no paper simulator can fully reproduce.',
  },
];

export const StrictCautionsPanel: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  if (compact) {
    return (
      <TactileGlassCard accent="neutral" tiltStrength={1.5} className="p-4 sm:p-5 border-white/25">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-white mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-white">
                Strict Risk Warnings & Discipline Cautions
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Practice strictly on simulated capital. Never trade real money you cannot afford to lose, never remove a stop-loss, and treat AI helper analysis purely as study feedback.
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] text-neutral-400 whitespace-nowrap shrink-0">
            Hiverland Safety Protocol
          </span>
        </div>
      </TactileGlassCard>
    );
  }

  return (
    <TactileGlassCard accent="neutral" tiltStrength={1.6} className="p-6 sm:p-8 border-white/25">
      <div className="flex flex-col gap-3 border-b border-white/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-neutral-300">
            <ShieldAlert className="h-4 w-4 text-white" />
            <span>Hiverland Risk Protocol · Developed by the Hiverland Team</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Strict Warnings & Trading Cautions
          </h2>
          <p className="text-xs sm:text-sm text-neutral-300 max-w-2xl">
            Read and respect these boundaries before practicing in the real-time demo trade game or studying market structure.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-neutral-300 shrink-0">
          <ShieldCheck className="h-4 w-4 text-white" />
          <span>1% Max Risk Standard</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STRICT_CAUTIONS.map((item) => (
          <div
            key={item.code}
            className="rounded-xl border border-white/15 bg-black/80 p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="font-mono">Caution {item.code}</span>
              <AlertTriangle className="h-3.5 w-3.5 text-white" />
            </div>
            <h3 className="font-display text-sm font-bold text-white">
              {item.title}
            </h3>
            <p className="text-xs text-neutral-300 leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </TactileGlassCard>
  );
};
