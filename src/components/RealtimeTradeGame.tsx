import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Compass,
  Flame,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StepForward,
  Trophy,
} from 'lucide-react';
import type { CurrencyCode, LedgerEntry } from '../types/academy';
import { StrictCautionsPanel } from './StrictCautionsPanel';
import { TactileGlassCard } from './TactileGlassCard';

interface OhlcCandle {
  step: number;
  o: number;
  h: number;
  l: number;
  c: number;
}

interface SimScenario {
  id: string;
  title: string;
  instrument: string;
  timeframe: string;
  decimals: number;
  spread: number;
  tickStep: number;
  keyLevelLabel: string;
  keyLevelPrice: number;
  stopDistance: number;
  briefing: string;
  candles: OhlcCandle[];
}

interface SimPosition {
  side: 'Long' | 'Short';
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  riskDollars: number;
  riskPct: number;
  openedAtStep: number;
  breakevenMoved?: boolean;
}

interface ClosedSimTrade {
  id: string;
  scenarioTitle: string;
  instrument: string;
  side: 'Long' | 'Short';
  entryPrice: number;
  exitPrice: number;
  rMultiple: number;
  pnlDollars: number;
  exitReason: 'Take Profit' | 'Stop-Loss' | 'Manual Close';
  loggedToMatrix?: boolean;
}

interface AiGuideResult {
  headline: string;
  marketRead: string;
  riskCheck: string;
  recommendedAction: string;
  nextStepHint: string;
  educationalNote: string;
}

interface RealtimeTradeGameProps {
  completedLessons: number;
  totalLessons: number;
  baseCurrency: CurrencyCode;
  onLogToMatrix: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => LedgerEntry;
  onNavigate: (view: 'overview' | 'game' | 'skill-tree' | 'rooms' | 'dashboard') => void;
}

function buildCandles(
  tuples: [number, number, number, number][]
): OhlcCandle[] {
  return tuples.map(([o, h, l, c], idx) => ({
    step: idx + 1,
    o,
    h,
    l,
    c,
  }));
}

const GAME_SCENARIOS: SimScenario[] = [
  {
    id: 'eurusd-london',
    title: 'London Overlap Pullback',
    instrument: 'EUR/USD',
    timeframe: '1H',
    decimals: 4,
    spread: 0.0002,
    tickStep: 0.0005,
    keyLevelLabel: 'London Demand Zone',
    keyLevelPrice: 1.084,
    stopDistance: 0.002,
    briefing:
      'Price pulled back into the 1.0840 London demand zone. Wait for rejection or bullish confirmation, risk 1% max, and let the real-time feed play out.',
    candles: buildCandles([
      [1.0825, 1.0836, 1.0821, 1.0833],
      [1.0833, 1.0845, 1.083, 1.0842],
      [1.0842, 1.0856, 1.084, 1.0854],
      [1.0854, 1.0868, 1.0851, 1.0865],
      [1.0865, 1.0872, 1.0858, 1.086],
      [1.086, 1.0862, 1.085, 1.0852],
      [1.0852, 1.0854, 1.0844, 1.0846],
      [1.0846, 1.0848, 1.0837, 1.0841],
      [1.0841, 1.0844, 1.0833, 1.0839],
      [1.0839, 1.0851, 1.0836, 1.0849],
      [1.0849, 1.0861, 1.0847, 1.0858],
      [1.0858, 1.0867, 1.0855, 1.0864],
      [1.0864, 1.0874, 1.0861, 1.0871],
      [1.0871, 1.0879, 1.0866, 1.0869],
      [1.0869, 1.0875, 1.0863, 1.0873],
      [1.0873, 1.0886, 1.0871, 1.0883],
      [1.0883, 1.0894, 1.088, 1.0891],
      [1.0891, 1.0898, 1.0884, 1.0887],
    ]),
  },
  {
    id: 'nas100-ny',
    title: 'NY Open Sweep & Reclaim',
    instrument: 'NAS100',
    timeframe: '15M',
    decimals: 1,
    spread: 1.5,
    tickStep: 6.5,
    keyLevelLabel: 'Pre-Market Support',
    keyLevelPrice: 19450.0,
    stopDistance: 35.0,
    briefing:
      'At New York open, price sweeps stops below 19450.0 before buyers step back in. Stay patient until price reclaims the level.',
    candles: buildCandles([
      [19478, 19488, 19468, 19472],
      [19472, 19479, 19460, 19463],
      [19463, 19469, 19452, 19456],
      [19456, 19462, 19447, 19452],
      [19452, 19458, 19441, 19444],
      [19444, 19450, 19428, 19434],
      [19434, 19449, 19422, 19446],
      [19446, 19462, 19442, 19458],
      [19458, 19474, 19455, 19470],
      [19470, 19485, 19467, 19481],
      [19481, 19492, 19474, 19477],
      [19477, 19496, 19473, 19493],
      [19493, 19512, 19490, 19507],
      [19507, 19524, 19502, 19518],
      [19518, 19529, 19510, 19514],
      [19514, 19532, 19511, 19528],
    ]),
  },
  {
    id: 'xauusd-sweep',
    title: 'Equal Highs Rejection',
    instrument: 'XAU/USD',
    timeframe: '1H',
    decimals: 2,
    spread: 0.35,
    tickStep: 1.4,
    keyLevelLabel: 'Equal Highs Resistance',
    keyLevelPrice: 2642.0,
    stopDistance: 6.0,
    briefing:
      'Gold tests double-top liquidity near 2642.00. Practice avoiding breakout FOMO and spotting bearish rejection.',
    candles: buildCandles([
      [2631.5, 2635.2, 2630.1, 2634.4],
      [2634.4, 2638.8, 2633.9, 2637.9],
      [2637.9, 2642.1, 2637.2, 2640.5],
      [2640.5, 2641.8, 2636.4, 2637.2],
      [2637.2, 2639.6, 2635.8, 2638.9],
      [2638.9, 2642.2, 2638.4, 2641.4],
      [2641.4, 2646.5, 2640.2, 2641.8],
      [2641.8, 2644.1, 2637.5, 2638.2],
      [2638.2, 2639.4, 2634.1, 2634.8],
      [2634.8, 2636.9, 2631.9, 2632.6],
      [2632.6, 2635.0, 2630.8, 2634.1],
      [2634.1, 2635.5, 2629.4, 2630.1],
      [2630.1, 2631.6, 2626.8, 2627.5],
      [2627.5, 2629.2, 2624.5, 2625.3],
    ]),
  },
];

function generateNextMarketCandle(
  prev: OhlcCandle,
  scenario: SimScenario,
  seedNum: number
): OhlcCandle {
  const wave = Math.sin(seedNum * 1.37) * 0.55 + Math.cos(seedNum * 0.63) * 0.45;
  const meanRevert =
    prev.c > scenario.keyLevelPrice + scenario.stopDistance * 4
      ? -0.25
      : prev.c < scenario.keyLevelPrice - scenario.stopDistance * 4
        ? 0.25
        : 0;
  const delta = (wave + meanRevert) * scenario.tickStep * 1.9;
  const open = prev.c;
  const close = Number((open + delta).toFixed(scenario.decimals));
  const wickUp = Math.abs(Math.sin(seedNum * 2.1)) * scenario.tickStep * 1.2;
  const wickDown = Math.abs(Math.cos(seedNum * 1.7)) * scenario.tickStep * 1.2;
  const high = Number((Math.max(open, close) + wickUp).toFixed(scenario.decimals));
  const low = Number((Math.min(open, close) - wickDown).toFixed(scenario.decimals));
  return {
    step: prev.step + 1,
    o: open,
    h: high,
    l: low,
    c: close,
  };
}

export const RealtimeTradeGame: React.FC<RealtimeTradeGameProps> = ({
  completedLessons,
  totalLessons,
  onLogToMatrix,
  onNavigate,
}) => {
  const prefersReduced = useReducedMotion();

  const [scenarioId, setScenarioId] = useState<string>(GAME_SCENARIOS[0].id);
  const scenario = useMemo(
    () => GAME_SCENARIOS.find((s) => s.id === scenarioId) || GAME_SCENARIOS[0],
    [scenarioId]
  );

  // Real-time stream state
  const [candles, setCandles] = useState<OhlcCandle[]>(() =>
    GAME_SCENARIOS[0].candles.slice(0, 8)
  );
  const [nextScriptIndex, setNextScriptIndex] = useState<number>(8);
  const [tickInCandle, setTickInCandle] = useState<number>(0); // 0..3 sub-ticks inside current live candle
  const [isLive, setIsLive] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 4>(1);

  // Demo Game Account & Score State
  const [demoBalance, setDemoBalance] = useState<number>(10000);
  const [disciplineScore, setDisciplineScore] = useState<number>(100);
  const [winStreak, setWinStreak] = useState<number>(0);
  const [riskPct, setRiskPct] = useState<number>(1);
  const [targetMultiple, setTargetMultiple] = useState<1.5 | 2 | 3>(2);
  const [openPosition, setOpenPosition] = useState<SimPosition | null>(null);
  const [closedTrades, setClosedTrades] = useState<ClosedSimTrade[]>([]);
  const [lastDecision, setLastDecision] = useState<string>(
    'Monitoring live real-time feed'
  );
  const [eventBanner, setEventBanner] = useState<string | null>(null);

  // Built-in AI Helper State
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiGuide, setAiGuide] = useState<AiGuideResult | null>(null);

  const tickSeedRef = useRef<number>(1);

  const currentCandle = candles[candles.length - 1];
  const prevCandle = candles[candles.length - 2] || currentCandle;

  const computeR = useCallback((pos: SimPosition, price: number): number => {
    const initialRisk = Math.abs(pos.entryPrice - pos.stopPrice);
    const denom = initialRisk > 0 ? initialRisk : 0.0001;
    const diff = pos.side === 'Long' ? price - pos.entryPrice : pos.entryPrice - price;
    return diff / denom;
  }, []);

  const unrealizedR = openPosition
    ? computeR(openPosition, currentCandle.c)
    : 0;
  const unrealizedDollars = openPosition
    ? unrealizedR * openPosition.riskDollars
    : 0;

  const finalizeClosedTrade = useCallback(
    (
      pos: SimPosition,
      exitPrice: number,
      reason: ClosedSimTrade['exitReason']
    ) => {
      const riskDist = Math.abs(pos.entryPrice - pos.stopPrice);
      const rVal =
        reason === 'Stop-Loss' && !pos.breakevenMoved
          ? -1
          : reason === 'Stop-Loss' && pos.breakevenMoved
            ? 0
            : riskDist > 0
              ? (pos.side === 'Long'
                  ? exitPrice - pos.entryPrice
                  : pos.entryPrice - exitPrice) / riskDist
              : 0;

      const roundedR = Number(rVal.toFixed(2));
      const pnlDollars = Number((roundedR * pos.riskDollars).toFixed(2));

      const record: ClosedSimTrade = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scenarioTitle: scenario.title,
        instrument: scenario.instrument,
        side: pos.side,
        entryPrice: pos.entryPrice,
        exitPrice,
        rMultiple: roundedR,
        pnlDollars,
        exitReason: reason,
      };

      setDemoBalance((b) => Math.max(0, Number((b + pnlDollars).toFixed(2))));
      setClosedTrades((prev) => [record, ...prev]);
      setOpenPosition(null);

      if (roundedR > 0.05) {
        setWinStreak((s) => s + 1);
        setDisciplineScore((d) =>
          Math.min(100, d + (pos.riskPct <= 1 ? 8 : 2))
        );
      } else if (roundedR < -0.05) {
        setWinStreak(0);
        setDisciplineScore((d) =>
          Math.max(0, d - (pos.riskPct > 1 ? 14 : 2))
        );
      }

      setLastDecision(
        `${reason}: Closed ${pos.side} @ ${exitPrice.toFixed(scenario.decimals)} (${
          roundedR >= 0 ? '+' : ''
        }${roundedR.toFixed(2)}R)`
      );
      setEventBanner(
        `${reason} filled at ${exitPrice.toFixed(scenario.decimals)} (${
          roundedR >= 0 ? '+' : ''
        }${roundedR.toFixed(2)}R / ${pnlDollars >= 0 ? '+' : '-'}$${Math.abs(
          pnlDollars
        ).toFixed(2)})`
      );
    },
    [scenario.decimals, scenario.instrument, scenario.title]
  );

  // Advance one real-time micro-tick (updates active candle OR closes & opens next candle)
  const advanceLiveTick = useCallback(
    (forceNewCandle = false) => {
      let nextClosedState: {
        pos: SimPosition;
        price: number;
        reason: ClosedSimTrade['exitReason'];
      } | null = null;

      setCandles((prevList) => {
        const list = [...prevList];
        const last = list[list.length - 1];

        if (!forceNewCandle && tickInCandle < 3) {
          // Intra-candle live price tick
          tickSeedRef.current += 1;
          const jitter =
            Math.sin(tickSeedRef.current * 1.91) * scenario.tickStep * 0.68;
          const nextClose = Number(
            (last.c + jitter).toFixed(scenario.decimals)
          );
          const updatedLast: OhlcCandle = {
            ...last,
            h: Math.max(last.h, nextClose),
            l: Math.min(last.l, nextClose),
            c: nextClose,
          };
          list[list.length - 1] = updatedLast;

          if (openPosition) {
            const hitSl =
              openPosition.side === 'Long'
                ? updatedLast.l <= openPosition.stopPrice
                : updatedLast.h >= openPosition.stopPrice;
            const hitTp =
              openPosition.side === 'Long'
                ? updatedLast.h >= openPosition.targetPrice
                : updatedLast.l <= openPosition.targetPrice;

            if (hitSl) {
              nextClosedState = {
                pos: openPosition,
                price: openPosition.stopPrice,
                reason: 'Stop-Loss',
              };
            } else if (hitTp) {
              nextClosedState = {
                pos: openPosition,
                price: openPosition.targetPrice,
                reason: 'Take Profit',
              };
            }
          }
          return list;
        }

        // Start a brand-new candle
        let nextBar: OhlcCandle;
        if (nextScriptIndex < scenario.candles.length) {
          nextBar = scenario.candles[nextScriptIndex];
        } else {
          tickSeedRef.current += 1;
          nextBar = generateNextMarketCandle(
            last,
            scenario,
            tickSeedRef.current + list.length
          );
        }

        if (openPosition) {
          const hitSl =
            openPosition.side === 'Long'
              ? nextBar.l <= openPosition.stopPrice
              : nextBar.h >= openPosition.stopPrice;
          const hitTp =
            openPosition.side === 'Long'
              ? nextBar.h >= openPosition.targetPrice
              : nextBar.l <= openPosition.targetPrice;
          if (hitSl) {
            nextClosedState = {
              pos: openPosition,
              price: openPosition.stopPrice,
              reason: 'Stop-Loss',
            };
          } else if (hitTp) {
            nextClosedState = {
              pos: openPosition,
              price: openPosition.targetPrice,
              reason: 'Take Profit',
            };
          }
        }

        const trimmed = [...list, nextBar].slice(-26);
        return trimmed;
      });

      if (forceNewCandle || tickInCandle >= 3) {
        setTickInCandle(0);
        if (nextScriptIndex < scenario.candles.length) {
          setNextScriptIndex((i) => i + 1);
        }
      } else {
        setTickInCandle((t) => t + 1);
      }

      if (nextClosedState) {
        const closed: {
          pos: SimPosition;
          price: number;
          reason: ClosedSimTrade['exitReason'];
        } = nextClosedState;
        finalizeClosedTrade(closed.pos, closed.price, closed.reason);
      }
    },
    [
      finalizeClosedTrade,
      nextScriptIndex,
      openPosition,
      scenario,
      tickInCandle,
    ]
  );

  // Real-Time Streaming Interval
  useEffect(() => {
    if (!isLive) return;
    const ms = speedMultiplier === 4 ? 260 : speedMultiplier === 2 ? 520 : 950;
    const timer = window.setInterval(() => {
      advanceLiveTick(false);
    }, ms);
    return () => window.clearInterval(timer);
  }, [advanceLiveTick, isLive, speedMultiplier]);

  const switchScenario = (id: string) => {
    const target =
      GAME_SCENARIOS.find((s) => s.id === id) || GAME_SCENARIOS[0];
    setScenarioId(target.id);
    setCandles(target.candles.slice(0, 8));
    setNextScriptIndex(8);
    setTickInCandle(0);
    setOpenPosition(null);
    setAiGuide(null);
    setAiError(null);
    setEventBanner(null);
    setLastDecision(`Switched live drill to ${target.instrument}`);
  };

  const resetFullGame = () => {
    setCandles(scenario.candles.slice(0, 8));
    setNextScriptIndex(8);
    setTickInCandle(0);
    setOpenPosition(null);
    setClosedTrades([]);
    setDemoBalance(10000);
    setDisciplineScore(100);
    setWinStreak(0);
    setAiGuide(null);
    setAiError(null);
    setEventBanner('Demo game bankroll reset to $10,000.00.');
  };

  const openTrade = (side: 'Long' | 'Short') => {
    if (openPosition) {
      setEventBanner('Close your active demo trade before opening another.');
      return;
    }

    const entryPrice =
      side === 'Long'
        ? Number((currentCandle.c + scenario.spread).toFixed(scenario.decimals))
        : currentCandle.c;

    const stopPrice =
      side === 'Long'
        ? Number((entryPrice - scenario.stopDistance).toFixed(scenario.decimals))
        : Number((entryPrice + scenario.stopDistance).toFixed(scenario.decimals));

    const targetPrice =
      side === 'Long'
        ? Number(
            (entryPrice + scenario.stopDistance * targetMultiple).toFixed(
              scenario.decimals
            )
          )
        : Number(
            (entryPrice - scenario.stopDistance * targetMultiple).toFixed(
              scenario.decimals
            )
          );

    const riskDollars = Number(((demoBalance * riskPct) / 100).toFixed(2));
    if (riskPct > 1) {
      setDisciplineScore((d) => Math.max(0, d - 12));
    }

    setOpenPosition({
      side,
      entryPrice,
      stopPrice,
      targetPrice,
      riskDollars,
      riskPct,
      openedAtStep: currentCandle.step,
    });
    setLastDecision(
      `Opened ${side} @ ${entryPrice.toFixed(scenario.decimals)} (${riskPct}% risk, ${targetMultiple}R target)`
    );
    setEventBanner(
      `Entered ${side} @ ${entryPrice.toFixed(
        scenario.decimals
      )} · SL ${stopPrice.toFixed(scenario.decimals)} · TP ${targetPrice.toFixed(
        scenario.decimals
      )}`
    );
  };

  const moveStopToBreakeven = () => {
    if (!openPosition || unrealizedR < 0.5) return;
    setOpenPosition((prev) =>
      prev
        ? {
            ...prev,
            stopPrice: prev.entryPrice,
            breakevenMoved: true,
          }
        : null
    );
    setDisciplineScore((d) => Math.min(100, d + 5));
    setLastDecision('Moved protective stop-loss to breakeven');
    setEventBanner('Stop-loss moved to entry price (risk eliminated).');
  };

  const handleLogTradeToMatrix = (trade: ClosedSimTrade) => {
    const minorUnits = Math.round(trade.pnlDollars * 100);
    const rBps = Math.round(trade.rMultiple * 100);
    const outcome =
      trade.rMultiple > 0.05
        ? 'Win'
        : trade.rMultiple < -0.05
          ? 'Loss'
          : 'Breakeven';
    onLogToMatrix({
      date: new Date().toISOString().slice(0, 10),
      instrument: trade.instrument,
      currency: 'USD',
      amountMinorUnits: minorUnits,
      rMultipleBasisPoints: rBps,
      outcome,
      dynamicValues: {
        session: 'Live Demo Game',
        setup: trade.scenarioTitle,
        bias: trade.side,
      },
      note: `Real-Time Trade Game (${trade.exitReason}) · ${trade.entryPrice.toFixed(
        scenario.decimals
      )} → ${trade.exitPrice.toFixed(scenario.decimals)}`,
    });
    setClosedTrades((prev) =>
      prev.map((item) =>
        item.id === trade.id ? { ...item, loggedToMatrix: true } : item
      )
    );
    setEventBanner(`Saved ${trade.instrument} trade into Student Ledger.`);
  };

  // Real-Time Zero-Latency Guide Evaluation (updates every live tick)
  const liveGuide = useMemo(() => {
    const dist = currentCandle.c - scenario.keyLevelPrice;
    const absDistRatio = Math.abs(dist) / scenario.stopDistance;
    const isBullBar = currentCandle.c >= currentCandle.o;
    const lowerWick =
      Math.min(currentCandle.o, currentCandle.c) - currentCandle.l;
    const upperWick =
      currentCandle.h - Math.max(currentCandle.o, currentCandle.c);
    const body = Math.max(scenario.tickStep * 0.25, Math.abs(currentCandle.c - currentCandle.o));

    const zoneStatus =
      absDistRatio <= 0.65
        ? 'Inside Key Reference Zone — Prime Decision Area'
        : dist > 0
          ? 'Trading Above Key Zone'
          : 'Trading Below Key Zone';

    const candleSignal =
      lowerWick > body * 1.15
        ? 'Strong lower rejection wick: buyers absorbed lower prices.'
        : upperWick > body * 1.15
          ? 'Upper rejection wick: sellers defended overhead levels.'
          : isBullBar
            ? 'Bullish candle pressure closing above open.'
            : 'Bearish candle pressure closing below open.';

    const riskWarning =
      riskPct > 1
        ? `STRICT CAUTION: ${riskPct}% risk exceeds the 1.0% safety ceiling ($${(
            (demoBalance * riskPct) /
            100
          ).toFixed(2)} at risk). Lower risk back to 0.5%–1.0%.`
        : `Nominal Protection: ${riskPct}% risk caps maximum loss at $${(
            (demoBalance * riskPct) /
            100
          ).toFixed(2)} with a hard stop-loss.`;

    let nextAction = 'Hold fire and wait for price to react clearly at the dashed key level.';
    if (openPosition) {
      if (unrealizedR >= 0.8 && !openPosition.breakevenMoved) {
        nextAction =
          'Trade is in +0.8R+ profit. Consider clicking Move SL to Breakeven to protect capital.';
      } else if (unrealizedR >= targetMultiple * 0.85) {
        nextAction =
          'Approaching Take Profit target. Avoid moving TP greedily—let your plan fill.';
      } else if (unrealizedR < -0.5) {
        nextAction =
          'Position is in drawdown. STRICT CAUTION: Never widen your stop-loss—let your hard SL protect you.';
      } else {
        nextAction =
          'Position active. Wait calmly for your predefined Stop-Loss or Take-Profit.';
      }
    } else if (absDistRatio <= 0.75) {
      nextAction =
        'Price is testing the Key Zone now. Confirm candle close direction before clicking Buy or Sell.';
    } else if (prevCandle.c < scenario.keyLevelPrice && currentCandle.c > scenario.keyLevelPrice) {
      nextAction = 'Fresh reclaim above key zone detected—evaluate Long setup with 1% risk.';
    }

    return { zoneStatus, candleSignal, riskWarning, nextAction };
  }, [
    currentCandle,
    demoBalance,
    openPosition,
    prevCandle,
    riskPct,
    scenario.keyLevelPrice,
    scenario.stopDistance,
    scenario.tickStep,
    targetMultiple,
    unrealizedR,
  ]);

  const askAiHelper = async (preset?: string) => {
    setAiLoading(true);
    setAiError(null);
    const questionText = (preset ?? aiQuestion).trim();
    try {
      const response = await fetch('/api/ai/sim-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioTitle: scenario.title,
          instrument: scenario.instrument,
          timeframe: scenario.timeframe,
          keyLevelLabel: scenario.keyLevelLabel,
          keyLevelPrice: scenario.keyLevelPrice,
          candleStep: currentCandle.step,
          totalCandles: Math.max(candles.length, scenario.candles.length),
          recentCandles: candles.slice(-10),
          accountBalance: demoBalance,
          riskPct,
          openPosition: openPosition
            ? {
                side: openPosition.side,
                entryPrice: openPosition.entryPrice,
                stopPrice: openPosition.stopPrice,
                unrealizedR,
              }
            : null,
          lastDecision,
          userQuestion: questionText || undefined,
        }),
      });

      const payload = (await response.json()) as {
        guide?: AiGuideResult;
        error?: string;
      };
      if (!response.ok || !payload.guide) {
        throw new Error(payload.error || 'AI Helper could not respond right now.');
      }
      setAiGuide(payload.guide);
      if (!preset) setAiQuestion('');
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'AI Helper connection failed.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Chart Geometry
  const chartStats = useMemo(() => {
    const prices = candles.flatMap((c) => [c.h, c.l]);
    prices.push(scenario.keyLevelPrice);
    if (openPosition) {
      prices.push(
        openPosition.entryPrice,
        openPosition.stopPrice,
        openPosition.targetPrice
      );
    }
    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const pad = Math.max((rawMax - rawMin) * 0.14, scenario.stopDistance * 0.45);
    return { minPrice: rawMin - pad, maxPrice: rawMax + pad };
  }, [candles, openPosition, scenario.keyLevelPrice, scenario.stopDistance]);

  const svgWidth = 760;
  const svgHeight = 335;
  const padL = 16;
  const padR = 82;
  const padT = 22;
  const padB = 26;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const priceToY = (p: number) =>
    padT +
    ((chartStats.maxPrice - p) /
      Math.max(1e-9, chartStats.maxPrice - chartStats.minPrice)) *
      plotH;

  const slotCount = Math.max(18, candles.length);
  const slotW = plotW / slotCount;
  const bodyW = Math.max(9, Math.min(18, slotW * 0.56));

  const bidQuote = currentCandle.c;
  const askQuote = Number((currentCandle.c + scenario.spread).toFixed(scenario.decimals));

  return (
    <div className="space-y-6">
      {/* Real-Time Demo Trade Game Header + Score HUD */}
      <TactileGlassCard accent="neutral" tiltStrength={1.6} className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300">
              <span>Hiverland Real-Time Simulation Trade Game</span>
              <span aria-hidden="true">·</span>
              <span>Developed by the Hiverland Team</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Live Candlestick Demo Game & AI Helper
            </h1>
            <p className="text-sm text-neutral-300 max-w-2xl">
              Trade a live-ticking monochrome market feed with simulated capital, follow the Real-Time Guide on the right, and call the AI Helper at any candle.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-white/15 bg-black/80 px-4 py-2.5">
              <p className="text-[11px] text-neutral-400">Demo Bankroll</p>
              <p className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-white">
                ${demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-black/80 px-4 py-2.5">
              <p className="text-[11px] text-neutral-400 inline-flex items-center gap-1">
                <Trophy className="h-3 w-3 text-white" />
                <span>Discipline</span>
              </p>
              <p className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-white">
                {disciplineScore}/100
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-black/80 px-4 py-2.5">
              <p className="text-[11px] text-neutral-400 inline-flex items-center gap-1">
                <Flame className="h-3 w-3 text-white" />
                <span>Streak</span>
              </p>
              <p className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-white">
                {winStreak}W
              </p>
            </div>
          </div>
        </div>
      </TactileGlassCard>

      {/* Scenario Selector + Live Speed Controls */}
      <TactileGlassCard accent="neutral" tiltStrength={1.2} className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-white/15 pb-4">
          <div className="flex flex-wrap gap-2">
            {GAME_SCENARIOS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchScenario(item.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  scenario.id === item.id ? 'liquid-btn-primary' : 'liquid-btn'
                }`}
              >
                {item.instrument} · {item.title}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLive((prev) => !prev)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                isLive ? 'liquid-btn-primary' : 'liquid-btn'
              }`}
            >
              {isLive ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Live Feed Running</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume Live Feed</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/80 p-1">
              {([1, 2, 4] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeedMultiplier(spd)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs transition-all ${
                    speedMultiplier === spd
                      ? 'bg-white text-black font-bold'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => advanceLiveTick(true)}
              className="liquid-btn rounded-xl px-3 py-2 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Next Bar</span>
            </button>

            <button
              type="button"
              onClick={resetFullGame}
              className="liquid-btn rounded-xl px-3 py-2 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset Game</span>
            </button>
          </div>
        </div>

        {/* Main 12-Column Split: Left 7 Chart & Execution | Right 5 Real-Time Guide + AI Helper */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left 7 Columns: Live Monochrome Chart + Game Orders */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/15 bg-black/95 p-4 space-y-3">
              {/* Live Bid/Ask Ticker Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-display text-sm font-bold text-white">
                    {scenario.instrument}
                  </span>
                  <span className="font-mono text-xs text-neutral-400">
                    {scenario.timeframe} · Bar #{currentCandle.step} · Tick {tickInCandle + 1}/4
                  </span>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="text-neutral-300">
                    Bid <strong className="text-white">{bidQuote.toFixed(scenario.decimals)}</strong>
                  </span>
                  <span className="text-neutral-300">
                    Ask <strong className="text-white">{askQuote.toFixed(scenario.decimals)}</strong>
                  </span>
                </div>
              </div>

              {/* Monochrome SVG Candlestick Viewport */}
              <div className="w-full overflow-hidden rounded-xl border border-white/15 bg-black">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={`${scenario.instrument} real-time simulated candlestick chart`}
                >
                  {[0.2, 0.4, 0.6, 0.8].map((frac) => {
                    const y = padT + frac * plotH;
                    const pVal =
                      chartStats.maxPrice -
                      frac * (chartStats.maxPrice - chartStats.minPrice);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgWidth - padR}
                          y2={y}
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="1"
                        />
                        <text
                          x={svgWidth - padR + 8}
                          y={y + 4}
                          fill="rgba(255,255,255,0.48)"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {pVal.toFixed(scenario.decimals)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Key Structure Level */}
                  {(() => {
                    const ky = priceToY(scenario.keyLevelPrice);
                    return (
                      <g>
                        <line
                          x1={padL}
                          y1={ky}
                          x2={svgWidth - padR}
                          y2={ky}
                          stroke="rgba(255,255,255,0.58)"
                          strokeWidth="1.25"
                          strokeDasharray="6 4"
                        />
                        <text
                          x={padL + 6}
                          y={ky - 6}
                          fill="#ffffff"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {scenario.keyLevelLabel} ({scenario.keyLevelPrice.toFixed(scenario.decimals)})
                        </text>
                      </g>
                    );
                  })()}

                  {/* Live Current Price Line */}
                  {(() => {
                    const ly = priceToY(currentCandle.c);
                    return (
                      <g>
                        <line
                          x1={padL}
                          y1={ly}
                          x2={svgWidth - padR}
                          y2={ly}
                          stroke="rgba(255,255,255,0.35)"
                          strokeWidth="1"
                          strokeDasharray="2 3"
                        />
                        <rect
                          x={svgWidth - padR + 4}
                          y={ly - 9}
                          width={72}
                          height={18}
                          rx="4"
                          fill="#ffffff"
                        />
                        <text
                          x={svgWidth - padR + 40}
                          y={ly + 3.5}
                          textAnchor="middle"
                          fill="#000000"
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {currentCandle.c.toFixed(scenario.decimals)}
                        </text>
                      </g>
                    );
                  })()}

                  {/* Active Trade Entry, SL & TP Lines */}
                  {openPosition && (
                    <g>
                      <line
                        x1={padL}
                        y1={priceToY(openPosition.entryPrice)}
                        x2={svgWidth - padR}
                        y2={priceToY(openPosition.entryPrice)}
                        stroke="#ffffff"
                        strokeWidth="1.6"
                      />
                      <text
                        x={padL + 6}
                        y={priceToY(openPosition.entryPrice) - 5}
                        fill="#ffffff"
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        ENTRY {openPosition.entryPrice.toFixed(scenario.decimals)}
                      </text>

                      <line
                        x1={padL}
                        y1={priceToY(openPosition.stopPrice)}
                        x2={svgWidth - padR}
                        y2={priceToY(openPosition.stopPrice)}
                        stroke="rgba(255,255,255,0.7)"
                        strokeWidth="1.3"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL + 6}
                        y={priceToY(openPosition.stopPrice) + 12}
                        fill="rgba(255,255,255,0.8)"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        SL {openPosition.stopPrice.toFixed(scenario.decimals)}
                      </text>

                      <line
                        x1={padL}
                        y1={priceToY(openPosition.targetPrice)}
                        x2={svgWidth - padR}
                        y2={priceToY(openPosition.targetPrice)}
                        stroke="#ffffff"
                        strokeOpacity="0.8"
                        strokeWidth="1.3"
                        strokeDasharray="8 4"
                      />
                      <text
                        x={padL + 6}
                        y={priceToY(openPosition.targetPrice) - 5}
                        fill="#ffffff"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        TP {openPosition.targetPrice.toFixed(scenario.decimals)}
                      </text>
                    </g>
                  )}

                  {/* Monochrome Candles */}
                  {candles.map((candle, idx) => {
                    const cx = padL + idx * slotW + slotW / 2;
                    const yHigh = priceToY(candle.h);
                    const yLow = priceToY(candle.l);
                    const yOpen = priceToY(candle.o);
                    const yClose = priceToY(candle.c);
                    const isBull = candle.c >= candle.o;
                    const bodyTop = Math.min(yOpen, yClose);
                    const bodyH = Math.max(2.5, Math.abs(yClose - yOpen));
                    const isLatest = idx === candles.length - 1;

                    return (
                      <g key={candle.step}>
                        <line
                          x1={cx}
                          y1={yHigh}
                          x2={cx}
                          y2={yLow}
                          stroke="#ffffff"
                          strokeOpacity={isLatest ? 1 : 0.78}
                          strokeWidth={isLatest ? '1.8' : '1.25'}
                        />
                        <rect
                          x={cx - bodyW / 2}
                          y={bodyTop}
                          width={bodyW}
                          height={bodyH}
                          rx="1.5"
                          fill={isBull ? '#ffffff' : '#000000'}
                          stroke="#ffffff"
                          strokeWidth={isLatest ? '1.8' : '1.25'}
                        />
                        {(candle.step === 1 || candle.step % 4 === 0 || isLatest) && (
                          <text
                            x={cx}
                            y={svgHeight - 8}
                            textAnchor="middle"
                            fill={isLatest ? '#ffffff' : 'rgba(255,255,255,0.45)'}
                            fontSize="9.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            #{candle.step}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Risk % + Target R Configuration */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-neutral-400 mr-1">Risk / Trade:</span>
                  {[0.5, 1, 2, 3].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setRiskPct(pct)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs transition-all ${
                        riskPct === pct ? 'liquid-btn-primary font-bold' : 'liquid-btn'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-neutral-400 mr-1">Target TP:</span>
                  {([1.5, 2, 3] as const).map((rMult) => (
                    <button
                      key={rMult}
                      type="button"
                      onClick={() => setTargetMultiple(rMult)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs transition-all ${
                        targetMultiple === rMult
                          ? 'liquid-btn-primary font-bold'
                          : 'liquid-btn'
                      }`}
                    >
                      {rMult}R
                    </button>
                  ))}
                </div>
              </div>

              {/* Strict Risk Warning if > 1% selected */}
              {riskPct > 1 && (
                <div className="rounded-xl border border-white/55 bg-neutral-950 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-white">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Strict Caution:</strong> Risking {riskPct}% per trade exceeds Hiverland&apos;s 1.0% capital preservation limit and lowers your Discipline Score on entry.
                  </span>
                </div>
              )}

              {/* Spring-Physics Game Trade Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/15">
                <motion.button
                  type="button"
                  onClick={() => openTrade('Long')}
                  disabled={Boolean(openPosition)}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  className="liquid-btn-primary rounded-xl px-3 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  <span>Buy Long</span>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={() => openTrade('Short')}
                  disabled={Boolean(openPosition)}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  className="liquid-btn rounded-xl px-3 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <ArrowDownRight className="h-4 w-4" />
                  <span>Sell Short</span>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={moveStopToBreakeven}
                  disabled={!openPosition || unrealizedR < 0.5 || Boolean(openPosition?.breakevenMoved)}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  className="liquid-btn rounded-xl px-3 py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <span>SL → Breakeven</span>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={() =>
                    openPosition &&
                    finalizeClosedTrade(
                      openPosition,
                      currentCandle.c,
                      'Manual Close'
                    )
                  }
                  disabled={!openPosition}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  className="liquid-btn rounded-xl px-3 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <span>Close Trade</span>
                </motion.button>
              </div>

              {openPosition && (
                <div className="rounded-xl border border-white/30 bg-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono text-white">
                    Live {openPosition.side} @ {openPosition.entryPrice.toFixed(scenario.decimals)} · SL {openPosition.stopPrice.toFixed(scenario.decimals)} · TP {openPosition.targetPrice.toFixed(scenario.decimals)}
                  </div>
                  <div className="font-mono font-bold text-white tabular-nums">
                    {unrealizedR >= 0 ? '+' : ''}
                    {unrealizedR.toFixed(2)}R (
                    {unrealizedDollars >= 0 ? '+' : '-'}$
                    {Math.abs(unrealizedDollars).toFixed(2)})
                  </div>
                </div>
              )}

              {eventBanner && (
                <div className="rounded-xl border border-white/20 bg-neutral-950 px-3.5 py-2.5 text-xs text-neutral-200">
                  {eventBanner}
                </div>
              )}
            </div>

            {/* Closed Trades Log */}
            {closedTrades.length > 0 && (
              <div className="rounded-2xl border border-white/15 bg-black/90 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-300">
                    Session Demo Trades
                  </h3>
                  <span className="font-mono text-xs text-neutral-400">
                    {closedTrades.length} completed
                  </span>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {closedTrades.map((trade) => (
                    <div
                      key={trade.id}
                      className="rounded-xl border border-white/15 bg-black px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">
                          {trade.instrument} · {trade.side}
                        </span>
                        <span className="ml-2 text-neutral-400">
                          ({trade.exitReason})
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-white tabular-nums">
                          {trade.rMultiple >= 0 ? '+' : ''}
                          {trade.rMultiple.toFixed(2)}R (
                          {trade.pnlDollars >= 0 ? '+' : '-'}$
                          {Math.abs(trade.pnlDollars).toFixed(2)})
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(trade.loggedToMatrix)}
                          onClick={() => handleLogTradeToMatrix(trade)}
                          className="liquid-btn rounded-lg px-2.5 py-1 text-[11px] font-medium disabled:opacity-45"
                        >
                          {trade.loggedToMatrix ? 'Logged ✓' : 'Log to Ledger'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Columns: Real-Time Guide + AI Helper */}
          <div className="lg:col-span-5 space-y-4">
            {/* Live Real-Time Guide (Zero-Latency Tick Telemetry) */}
            <div className="rounded-2xl border border-white/25 bg-black/90 p-5 space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-white" />
                  <h3 className="font-display text-sm font-bold text-white">
                    Real-Time Guide
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-neutral-400">
                  Live Bar #{currentCandle.step}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl border border-white/15 bg-neutral-950 p-3 space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    Zone Proximity
                  </p>
                  <p className="font-semibold text-white">{liveGuide.zoneStatus}</p>
                  <p className="text-neutral-300 leading-relaxed">
                    {liveGuide.candleSignal}
                  </p>
                </div>

                <div className="rounded-xl border border-white/15 bg-neutral-950 p-3 space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    Strict Risk Check
                  </p>
                  <p className="text-neutral-200 leading-relaxed">
                    {liveGuide.riskWarning}
                  </p>
                </div>

                <div className="rounded-xl border border-white/30 bg-white/10 p-3 space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-300">
                    Recommended Next Step
                  </p>
                  <p className="font-medium text-white leading-relaxed">
                    {liveGuide.nextAction}
                  </p>
                </div>
              </div>
            </div>

            {/* Hiverland AI Helper (On-Demand Deep Analysis) */}
            <div className="rounded-2xl border border-white/25 bg-black/90 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-white" />
                  <h3 className="font-display text-sm font-bold text-white">
                    AI Helper Analysis
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('skill-tree')}
                  className="text-[11px] text-neutral-300 hover:text-white underline underline-offset-2"
                >
                  Lessons ({completedLessons}/{totalLessons})
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Analyze this live candle',
                  'Should I enter or wait?',
                  'Check my stop & risk',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={aiLoading}
                    onClick={() => askAiHelper(preset)}
                    className="liquid-btn rounded-lg px-2.5 py-1.5 text-[11px] font-medium disabled:opacity-50"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      askAiHelper();
                    }
                  }}
                  placeholder="Ask AI Helper about this live chart..."
                  className="flex-1 rounded-xl border border-white/20 bg-neutral-950 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white/60 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => askAiHelper()}
                  className="liquid-btn-primary rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  {aiLoading ? 'Analyzing...' : 'Ask AI'}
                </button>
              </div>

              {aiError && (
                <div className="rounded-xl border border-white/40 bg-black p-3 text-xs text-neutral-200 leading-relaxed">
                  {aiError}
                </div>
              )}

              {aiGuide ? (
                <div className="space-y-2.5 text-xs">
                  <div className="rounded-xl border border-white/30 bg-white/10 p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-neutral-300">
                        AI Signal
                      </span>
                      <span className="rounded-md border border-white/30 bg-black px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {aiGuide.recommendedAction}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-white">
                      {aiGuide.headline}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-neutral-950 p-3 space-y-1">
                    <p className="font-mono text-[10px] text-neutral-400">
                      CANDLE & LIQUIDITY READ
                    </p>
                    <p className="text-neutral-200 leading-relaxed">
                      {aiGuide.marketRead}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-neutral-950 p-3 space-y-1">
                    <p className="font-mono text-[10px] text-neutral-400">
                      RISK & CAUTION CHECK
                    </p>
                    <p className="text-neutral-200 leading-relaxed">
                      {aiGuide.riskCheck}
                    </p>
                  </div>

                  <div className="flex items-start gap-2 rounded-xl border border-white/15 bg-black p-2.5 text-[11px] text-neutral-400">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-white mt-0.5" />
                    <span>{aiGuide.educationalNote}</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/20 bg-black/70 p-4 text-center space-y-2">
                  <Bot className="h-6 w-6 text-neutral-300 mx-auto" />
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Click <strong>Ask AI</strong> above for live AI analysis of the current candle, key level, and your risk parameters—or open the floating <strong>AI Helper</strong> orb in the corner anytime.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </TactileGlassCard>

      {/* Strict Risk Caution Reminder Below Game */}
      <StrictCautionsPanel compact />
    </div>
  );
};
