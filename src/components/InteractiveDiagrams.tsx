import React, { useState } from 'react';
import { InteractiveDiagramKey } from '../types/academy';

interface InteractiveDiagramProps {
  diagramKey: InteractiveDiagramKey;
}

export const InteractiveDiagram: React.FC<InteractiveDiagramProps> = ({ diagramKey }) => {
  switch (diagramKey) {
    case 'order-types':
      return <OrderTypesVisualizer />;
    case 'sessions-overlap':
      return <SessionsOverlapVisualizer />;
    case 'candlestick-lab':
      return <CandlestickLab />;
    case 'drawdown-math':
      return <DrawdownRecoveryVisualizer />;
    case 'expectancy-lab':
      return <ExpectancySimulator />;
  }
};

function OrderTypesVisualizer() {
  const [selectedOrder, setSelectedOrder] = useState<'market' | 'limit' | 'stop'>('limit');
  const [spreadPips, setSpreadPips] = useState<number>(1.2);

  const bidPrice = 1.0850;
  const askPrice = +(bidPrice + spreadPips * 0.0001).toFixed(5);

  const details = {
    market: {
      title: 'Buy Market Order',
      trigger: `Executes immediately at Ask (${askPrice.toFixed(4)})`,
      priority: 'Speed over price',
      spreadImpact: `Immediate open P&L: -${spreadPips.toFixed(1)} pips`,
      note: 'Fills instantly on the current best Ask offer. Best only when immediate entry matters more than saving 1–3 pips.',
      markerY: 96,
      markerLabel: `Fill @ Ask ${askPrice.toFixed(4)}`,
    },
    limit: {
      title: 'Buy Limit Order',
      trigger: 'Rests below market @ 1.0825',
      priority: 'Price precision over guaranteed fill',
      spreadImpact: 'Executes only when Ask drops to 1.0825',
      note: 'Waits patiently for a pullback into your planned zone. Protects you from chasing extended candles.',
      markerY: 162,
      markerLabel: 'Buy Limit @ 1.0825',
    },
    stop: {
      title: 'Protective Sell Stop-Loss',
      trigger: 'Rests below entry @ 1.0805',
      priority: 'Capital protection',
      spreadImpact: 'Triggers market exit when Bid touches 1.0805',
      note: 'Caps your maximum loss automatically if your trade thesis fails. Always paired with position sizing.',
      markerY: 204,
      markerLabel: 'Stop-Loss @ 1.0805',
    },
  }[selectedOrder];

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">Interactive Simulation · Order Execution</p>
          <h4 className="mt-1 text-base font-semibold text-white">
            Bid / Ask Spread & Order Placement Ladder
          </h4>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-black p-1 border border-neutral-800">
          {(
            [
              { id: 'market', label: 'Market' },
              { id: 'limit', label: 'Buy Limit' },
              { id: 'stop', label: 'Stop-Loss' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSelectedOrder(btn.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedOrder === btn.id
                  ? 'bg-white text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <svg
            viewBox="0 0 460 230"
            className="w-full rounded-lg border border-neutral-800 bg-black"
            role="img"
            aria-label="Interactive price ladder showing Bid, Ask, and selected order placement"
          >
            {[40, 80, 120, 160, 200].map((y) => (
              <line key={y} x1="20" y1={y} x2="440" y2={y} stroke="#262626" strokeDasharray="3 3" />
            ))}

            <polyline
              fill="none"
              stroke="#737373"
              strokeWidth="2"
              points="28,150 75,130 120,142 170,115 220,122 270,104"
            />
            <circle cx="270" cy="104" r="4" fill="#FFFFFF" />

            <line x1="270" y1="96" x2="430" y2="96" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x="280" y="88" fill="#FFFFFF" fontSize="11" fontFamily="JetBrains Mono, monospace">
              ASK {askPrice.toFixed(5)}
            </text>

            <line x1="270" y1="112" x2="430" y2="112" stroke="#A3A3A3" strokeWidth="1.5" />
            <text x="280" y="126" fill="#A3A3A3" fontSize="11" fontFamily="JetBrains Mono, monospace">
              BID {bidPrice.toFixed(5)}
            </text>

            <rect x="415" y="96" width="12" height="16" fill="#FFFFFF" fillOpacity="0.2" />

            <line
              x1="40"
              y1={details.markerY}
              x2="430"
              y2={details.markerY}
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeDasharray={selectedOrder === 'market' ? undefined : '6 4'}
            />
            <rect x="40" y={details.markerY - 12} width="170" height="22" rx="4" fill="#FFFFFF" />
            <text
              x="48"
              y={details.markerY + 3}
              fill="#000000"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {details.markerLabel}
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div>
            <label htmlFor="spread-slider" className="flex items-center justify-between text-xs font-medium text-neutral-300">
              <span>Simulated Broker Spread</span>
              <span className="font-mono tabular-nums text-white">{spreadPips.toFixed(1)} pips</span>
            </label>
            <input
              id="spread-slider"
              type="range"
              min={0.2}
              max={4.0}
              step={0.2}
              value={spreadPips}
              onChange={(e) => setSpreadPips(Number(e.target.value))}
              className="mt-2 w-full accent-white cursor-pointer"
            />
          </div>

          <div className="space-y-2 border-t border-neutral-800 pt-3 text-sm">
            <p className="font-semibold text-white">{details.title}</p>
            <p className="text-xs font-mono tabular-nums text-neutral-300">{details.trigger}</p>
            <p className="text-xs text-neutral-400 leading-relaxed">{details.note}</p>
            <div className="pt-1 text-xs text-neutral-300">
              <span className="text-neutral-500">Priority: </span>
              <span className="font-medium text-white">{details.priority}</span>
            </div>
            <div className="text-xs text-neutral-300">
              <span className="text-neutral-500">Cost Mechanic: </span>
              <span className="font-mono tabular-nums text-white">{details.spreadImpact}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SessionsOverlapVisualizer() {
  const [utcHour, setUtcHour] = useState<number>(14);

  const sessions = [
    { name: 'Sydney', start: 22, end: 7, note: 'Lower liquidity; quieter range behavior.' },
    { name: 'Tokyo', start: 0, end: 9, note: 'Active for JPY, AUD, and Asian equity flows.' },
    { name: 'London', start: 8, end: 17, note: 'Deep European liquidity; sets key daily swings.' },
    { name: 'New York', start: 13, end: 22, note: 'USD volume & US macro news catalyst window.' },
  ];

  const isSessionOpen = (start: number, end: number, hour: number) => {
    if (start < end) return hour >= start && hour < end;
    return hour >= start || hour < end;
  };

  const activeSessions = sessions.filter((s) => isSessionOpen(s.start, s.end, utcHour));
  const isLondonNyOverlap = utcHour >= 13 && utcHour < 17;
  const isRollover = utcHour >= 21 && utcHour < 23;

  const liquidityLabel = isLondonNyOverlap
    ? 'Peak Liquidity · London–NY Overlap'
    : isRollover
      ? 'Caution · Daily Rollover (Wider Spreads)'
      : activeSessions.length >= 2
        ? 'Elevated Volume · Session Overlap'
        : 'Moderate / Single-Hub Volume';

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">Interactive Timeline · 24-Hour Global Cycle</p>
          <h4 className="mt-1 text-base font-semibold text-white">
            Session Overlap & Liquidity Explorer
          </h4>
        </div>
        <div className="font-mono tabular-nums text-sm font-semibold text-white">
          {String(utcHour).padStart(2, '0')}:00 UTC
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="utc-hour-slider" className="flex items-center justify-between text-xs text-neutral-300">
          <span>Inspect Hour (UTC)</span>
          <span className="text-white font-medium">{liquidityLabel}</span>
        </label>
        <input
          id="utc-hour-slider"
          type="range"
          min={0}
          max={23}
          step={1}
          value={utcHour}
          onChange={(e) => setUtcHour(Number(e.target.value))}
          className="mt-2 w-full accent-white cursor-pointer"
        />
        <div className="mt-1 flex justify-between font-mono tabular-nums text-[11px] text-neutral-500">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:00</span>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {sessions.map((s) => {
          const open = isSessionOpen(s.start, s.end, utcHour);
          return (
            <div key={s.name} className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-3 sm:col-span-2 text-xs font-medium text-neutral-200">
                <span>{s.name}</span>
              </div>
              <div className="col-span-9 sm:col-span-10">
                <div className="relative h-6 rounded bg-black border border-neutral-800 overflow-hidden">
                  {Array.from({ length: 24 }).map((_, h) => {
                    const activeHour = isSessionOpen(s.start, s.end, h);
                    const isCursor = h === utcHour;
                    return (
                      <div
                        key={h}
                        style={{
                          left: `${(h / 24) * 100}%`,
                          width: `${100 / 24}%`,
                          backgroundColor: activeHour ? '#FFFFFF' : 'transparent',
                          opacity: activeHour ? (isCursor ? 0.35 : 0.16) : 0,
                        }}
                        className="absolute top-0 bottom-0 transition-opacity"
                      />
                    );
                  })}
                  <div
                    style={{ left: `${((utcHour + 0.5) / 24) * 100}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-white"
                  />
                  <span className="relative z-10 flex h-full items-center justify-between px-2.5 text-[11px] font-mono tabular-nums text-neutral-100">
                    <span>
                      {String(s.start).padStart(2, '0')}:00–{String(s.end).padStart(2, '0')}:00 UTC
                    </span>
                    <span className={open ? 'text-white font-semibold' : 'text-neutral-500'}>
                      {open ? 'OPEN' : 'CLOSED'}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 border-t border-neutral-800 pt-3 text-xs text-neutral-300">
        {activeSessions.length > 0 ? (
          <span>
            Active desks: <strong className="text-white">{activeSessions.map((s) => s.name).join(' + ')}</strong>.{' '}
            {isLondonNyOverlap
              ? 'London and New York overlap here—ideal window for studying clean momentum and tight spreads.'
              : activeSessions[0].note}
          </span>
        ) : (
          <span>Quiet transition window.</span>
        )}
      </div>
    </div>
  );
}

function CandlestickLab() {
  const [open, setOpen] = useState<number>(40);
  const [close, setClose] = useState<number>(72);
  const [high, setHigh] = useState<number>(82);
  const [low, setLow] = useState<number>(28);

  const safeHigh = Math.max(high, open, close);
  const safeLow = Math.min(low, open, close);
  const totalRange = Math.max(safeHigh - safeLow, 1);
  const bodySize = Math.abs(close - open);
  const bodyPct = Math.round((bodySize / totalRange) * 100);
  const upperWick = safeHigh - Math.max(open, close);
  const lowerWick = Math.min(open, close) - safeLow;
  const isBullish = close >= open;

  const applyPreset = (preset: 'momentum' | 'pin-bull' | 'doji') => {
    if (preset === 'momentum') {
      setOpen(24);
      setClose(80);
      setHigh(84);
      setLow(20);
    } else if (preset === 'pin-bull') {
      setOpen(68);
      setClose(78);
      setHigh(82);
      setLow(18);
    } else {
      setOpen(52);
      setClose(53);
      setHigh(78);
      setLow(26);
    }
  };

  let archetype = 'Balanced Session Candle';
  let interpretation = 'Buyers and sellers contested range evenly across the interval.';
  if (bodyPct >= 65) {
    archetype = isBullish ? 'Bullish Momentum (Marubozu-style)' : 'Bearish Momentum';
    interpretation = isBullish
      ? 'Buyers controlled nearly the entire session from open to close with minimal rejection.'
      : 'Sellers pressed price downward decisively with very little bounce before the close.';
  } else if (bodyPct <= 18) {
    archetype = 'Indecision Doji';
    interpretation = 'Open and close ended near the same price despite intrabar swings—wait for the next candle for direction.';
  } else if (lowerWick > bodySize * 1.8 && lowerWick > upperWick * 2) {
    archetype = 'Lower-Wick Rejection (Hammer / Pin Bar)';
    interpretation = 'Sellers drove price down intrabar, but buyers stepped in firmly to reject the lows before close.';
  } else if (upperWick > bodySize * 1.8 && upperWick > lowerWick * 2) {
    archetype = 'Upper-Wick Rejection (Shooting Star / Pin Bar)';
    interpretation = 'Buyers pushed higher intrabar, but sellers absorbed demand and pushed the close back down.';
  }

  const toY = (val: number) => 200 - (val / 100) * 180;
  const bodyTopY = toY(Math.max(open, close));
  const bodyBottomY = toY(Math.min(open, close));
  const bodyHeight = Math.max(bodyBottomY - bodyTopY, 3);

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">Interactive Anatomy Lab · OHLC Builder</p>
          <h4 className="mt-1 text-base font-semibold text-white">
            Live Candlestick Psychology Explorer
          </h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('momentum')}
            className="whitespace-nowrap shrink-0 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors"
          >
            Momentum
          </button>
          <button
            type="button"
            onClick={() => applyPreset('pin-bull')}
            className="whitespace-nowrap shrink-0 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors"
          >
            Rejection Pin
          </button>
          <button
            type="button"
            onClick={() => applyPreset('doji')}
            className="whitespace-nowrap shrink-0 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors"
          >
            Doji
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
        <div className="lg:col-span-5 flex justify-center">
          <svg
            viewBox="0 0 260 220"
            className="w-full max-w-[260px] rounded-lg border border-neutral-800 bg-black"
            role="img"
            aria-label={`Candlestick diagram showing ${archetype}`}
          >
            {[40, 80, 120, 160, 200].map((y) => (
              <line key={y} x1="16" y1={y} x2="244" y2={y} stroke="#262626" strokeDasharray="3 3" />
            ))}
            <line
              x1="115"
              y1={toY(safeHigh)}
              x2="115"
              y2={toY(safeLow)}
              stroke="#FFFFFF"
              strokeWidth="3"
            />
            {/* Bullish = Solid Pure White, Bearish = Hollow Black with White Stroke */}
            <rect
              x="92"
              y={bodyTopY}
              width="46"
              height={bodyHeight}
              rx="2"
              fill={isBullish ? '#FFFFFF' : '#000000'}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <text x="150" y={toY(safeHigh) + 4} fill="#A3A3A3" fontSize="10" fontFamily="JetBrains Mono, monospace">
              High {safeHigh}
            </text>
            <text x="150" y={toY(safeLow) + 4} fill="#A3A3A3" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Low {safeLow}
            </text>
            <text x="18" y={toY(open) + 4} fill="#D4D4D4" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Open {open}
            </text>
            <text x="18" y={toY(close) + 4} fill="#FFFFFF" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Close {close}
            </text>
          </svg>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ohlc-open" className="flex justify-between text-xs text-neutral-300">
                <span>Open</span>
                <span className="font-mono tabular-nums">{open}</span>
              </label>
              <input
                id="ohlc-open"
                type="range"
                min={10}
                max={90}
                value={open}
                onChange={(e) => setOpen(Number(e.target.value))}
                className="mt-1 w-full accent-white cursor-pointer"
              />
            </div>
            <div>
              <label htmlFor="ohlc-close" className="flex justify-between text-xs text-neutral-300">
                <span>Close</span>
                <span className="font-mono tabular-nums">{close}</span>
              </label>
              <input
                id="ohlc-close"
                type="range"
                min={10}
                max={90}
                value={close}
                onChange={(e) => setClose(Number(e.target.value))}
                className="mt-1 w-full accent-white cursor-pointer"
              />
            </div>
            <div>
              <label htmlFor="ohlc-high" className="flex justify-between text-xs text-neutral-300">
                <span>High</span>
                <span className="font-mono tabular-nums">{safeHigh}</span>
              </label>
              <input
                id="ohlc-high"
                type="range"
                min={Math.max(open, close)}
                max={98}
                value={safeHigh}
                onChange={(e) => setHigh(Number(e.target.value))}
                className="mt-1 w-full accent-white cursor-pointer"
              />
            </div>
            <div>
              <label htmlFor="ohlc-low" className="flex justify-between text-xs text-neutral-300">
                <span>Low</span>
                <span className="font-mono tabular-nums">{safeLow}</span>
              </label>
              <input
                id="ohlc-low"
                type="range"
                min={2}
                max={Math.min(open, close)}
                value={safeLow}
                onChange={(e) => setLow(Number(e.target.value))}
                className="mt-1 w-full accent-white cursor-pointer"
              />
            </div>
          </div>

          <div className="border-t border-neutral-800 pt-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">
                {isBullish ? '▲ Bullish Close (Filled)' : '▼ Bearish Close (Hollow)'} · {archetype}
              </span>
              <span className="font-mono tabular-nums text-neutral-400">
                Body {bodyPct}% of total range
              </span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">{interpretation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DrawdownRecoveryVisualizer() {
  const [drawdownPct, setDrawdownPct] = useState<number>(25);

  const remainingPct = 100 - drawdownPct;
  const requiredGainPct = remainingPct > 0 ? (drawdownPct / remainingPct) * 100 : 0;
  const startingCapital = 10000;
  const remainingCapital = startingCapital * (remainingPct / 100);
  const consecutiveOnePctLosses = Math.floor(
    Math.log(remainingPct / 100) / Math.log(0.99)
  );

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">Interactive Math · Capital Preservation</p>
          <h4 className="mt-1 text-base font-semibold text-white">
            Drawdown Asymmetry vs. The 1% Risk Rule
          </h4>
        </div>
        <span className="font-mono tabular-nums text-sm font-semibold text-white">
          -{drawdownPct}% Account Drawdown
        </span>
      </div>

      <div className="mt-4">
        <label htmlFor="drawdown-slider" className="flex items-center justify-between text-xs text-neutral-300">
          <span>Simulate Account Loss (%)</span>
          <span className="font-mono tabular-nums text-white">
            ${remainingCapital.toLocaleString('en-US', { maximumFractionDigits: 0 })} remaining of $10,000
          </span>
        </label>
        <input
          id="drawdown-slider"
          type="range"
          min={5}
          max={75}
          step={5}
          value={drawdownPct}
          onChange={(e) => setDrawdownPct(Number(e.target.value))}
          className="mt-2 w-full accent-white cursor-pointer"
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-neutral-800 pt-4">
        <div>
          <p className="text-xs text-neutral-400">Account Drawdown</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-bold text-neutral-300">
            -{drawdownPct.toFixed(0)}%
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">From $10,000 peak</p>
        </div>

        <div>
          <p className="text-xs text-neutral-400">Gain Needed to Break Even</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-bold text-white">
            +{requiredGainPct.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">On reduced capital base</p>
        </div>

        <div>
          <p className="text-xs text-neutral-400">1% Losing Streak Buffer</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-bold text-white">
            {consecutiveOnePctLosses} losses
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">Consecutive 1% losses to reach -{drawdownPct}%</p>
        </div>
      </div>
    </div>
  );
}

function ExpectancySimulator() {
  const [winRatePct, setWinRatePct] = useState<number>(45);
  const [avgWinR, setAvgWinR] = useState<number>(2.5);
  const [tradeCount, setTradeCount] = useState<number>(30);

  const lossRate = (100 - winRatePct) / 100;
  const winRate = winRatePct / 100;
  const expectancyR = winRate * avgWinR - lossRate * 1.0;
  const netProjectedR = expectancyR * tradeCount;
  const breakEvenWinRatePct = (1 / (1 + avgWinR)) * 100;

  const points: number[] = [0];
  let cumR = 0;
  let stepAccumulator = 0;
  for (let i = 1; i <= tradeCount; i++) {
    stepAccumulator += winRate;
    if (stepAccumulator >= 1) {
      stepAccumulator -= 1;
      cumR += avgWinR;
    } else {
      cumR -= 1;
    }
    points.push(cumR);
  }

  const minR = Math.min(0, ...points) - 2;
  const maxR = Math.max(4, ...points) + 2;
  const rangeR = Math.max(maxR - minR, 1);

  const toSvgX = (idx: number) => 28 + (idx / Math.max(tradeCount, 1)) * 404;
  const toSvgY = (val: number) => 172 - ((val - minR) / rangeR) * 144;
  const polylinePoints = points
    .map((val, idx) => `${toSvgX(idx).toFixed(1)},${toSvgY(val).toFixed(1)}`)
    .join(' ');
  const zeroY = toSvgY(0);

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <p className="text-xs font-medium text-neutral-400">Interactive Simulation · Sample Expectancy</p>
          <h4 className="mt-1 text-base font-semibold text-white">
            Win Rate vs. R-Multiple Trajectory ({tradeCount}-Trade Sample)
          </h4>
        </div>
        <span className="font-mono tabular-nums text-sm font-semibold text-white">
          {expectancyR >= 0 ? '▲ Positive +' : '▼ Negative '}
          {expectancyR.toFixed(2)}R / trade
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7">
          <svg
            viewBox="0 0 460 190"
            className="w-full rounded-lg border border-neutral-800 bg-black"
            role="img"
            aria-label="Simulated cumulative R-multiple curve over a sample of trades"
          >
            <line
              x1="28"
              y1={zeroY}
              x2="432"
              y2={zeroY}
              stroke="#404040"
              strokeDasharray="4 4"
            />
            <text x="8" y={zeroY + 3} fill="#737373" fontSize="9" fontFamily="JetBrains Mono, monospace">
              0R
            </text>
            <polyline
              fill="none"
              stroke={expectancyR >= 0 ? '#FFFFFF' : '#737373'}
              strokeWidth="2.5"
              strokeDasharray={expectancyR >= 0 ? undefined : '5 3'}
              points={polylinePoints}
            />
            <circle
              cx={toSvgX(points.length - 1)}
              cy={toSvgY(points[points.length - 1])}
              r="4"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div>
            <label htmlFor="exp-winrate" className="flex justify-between text-xs text-neutral-300">
              <span>Win Rate (%)</span>
              <span className="font-mono tabular-nums text-white">{winRatePct}%</span>
            </label>
            <input
              id="exp-winrate"
              type="range"
              min={20}
              max={80}
              step={5}
              value={winRatePct}
              onChange={(e) => setWinRatePct(Number(e.target.value))}
              className="mt-1.5 w-full accent-white cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="exp-avgr" className="flex justify-between text-xs text-neutral-300">
              <span>Average Win (R-Multiple)</span>
              <span className="font-mono tabular-nums text-white">{avgWinR.toFixed(1)}R</span>
            </label>
            <input
              id="exp-avgr"
              type="range"
              min={1.0}
              max={4.5}
              step={0.5}
              value={avgWinR}
              onChange={(e) => setAvgWinR(Number(e.target.value))}
              className="mt-1.5 w-full accent-white cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="exp-count" className="flex justify-between text-xs text-neutral-300">
              <span>Sample Size</span>
              <span className="font-mono tabular-nums text-white">{tradeCount} trades</span>
            </label>
            <input
              id="exp-count"
              type="range"
              min={15}
              max={60}
              step={5}
              value={tradeCount}
              onChange={(e) => setTradeCount(Number(e.target.value))}
              className="mt-1.5 w-full accent-white cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-neutral-800 pt-3 text-xs">
            <div>
              <p className="text-neutral-400">Net {tradeCount}-Trade Result</p>
              <p className="mt-0.5 font-mono tabular-nums text-base font-bold text-white">
                {netProjectedR >= 0 ? '+' : ''}
                {netProjectedR.toFixed(1)}R
              </p>
            </div>
            <div>
              <p className="text-neutral-400">Break-Even Win Rate</p>
              <p className="mt-0.5 font-mono tabular-nums text-base font-bold text-white">
                {breakEvenWinRatePct.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
