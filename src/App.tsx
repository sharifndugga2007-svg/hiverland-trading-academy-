import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Calculator,
  CheckCircle2,
  GitBranch,
  Layers,
  MessageSquare,
  Play,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { AiMentorCore } from './components/AiMentorCore';
import { IntroSplash } from './components/IntroSplash';
import { KnowledgeCheck } from './components/KnowledgeCheck';
import { LiveWorkspaceHub } from './components/LiveWorkspaceHub';
import { ObsidianMarketBackdrop } from './components/ObsidianMarketBackdrop';
import { PositionCalculator } from './components/PositionCalculator';
import { ProgressWorkspace } from './components/ProgressWorkspace';
import { RealtimeTradeGame } from './components/RealtimeTradeGame';
import { StrictCautionsPanel } from './components/StrictCautionsPanel';
import { TactileGlassCard } from './components/TactileGlassCard';
import { TrackingMatrix } from './components/TrackingMatrix';
import { TradingPathSkillTree } from './components/TradingPathSkillTree';
import { BEGINNER_QUIZ_QUESTIONS, CURRICULUM_MODULES } from './data/curriculum';
import {
  convertMinorUnitsInteger,
  formatMinorUnits,
  useAcademyStorage,
} from './hooks/useAcademyStorage';
import { useHiverlandHub } from './hooks/useHiverlandHub';

type ActiveView = 'overview' | 'game' | 'skill-tree' | 'rooms' | 'dashboard';
type DashboardPanel = 'ledger' | 'quiz' | 'notes';

const HIVERLAND_LOGO_SRC =
  '/assets/aistudio/Geometric_Minimalist_Logo_Featuring_Hexagon_and__H__20261001_180031_0000_01b64167.png';

export default function App() {
  const prefersReduced = useReducedMotion();
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [logoLoadError, setLogoLoadError] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [dashboardPanel, setDashboardPanel] = useState<DashboardPanel>('ledger');
  const [selectedModuleId, setSelectedModuleId] = useState<string>('beg-01');

  const {
    state,
    toggleModuleCompleted,
    setQuizAnswer,
    resetQuiz,
    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    addNote,
    updateNote,
    deleteNote,
    setSchemaProfile,
    addCustomColumn,
    removeCustomColumn,
    setBaseCurrency,
    updateFxRate,
    resetFxRates,
    addLedgerEntry,
    deleteLedgerEntry,
    resetStudyProgress,
    exportStudyDataJson,
  } = useAcademyStorage();

  const hub = useHiverlandHub();

  const totalLessons = CURRICULUM_MODULES.length;
  const lessonsDone = state.completedModuleIds.length;
  const masteryPct = Math.round((lessonsDone / totalLessons) * 100);
  const quizCorrect = BEGINNER_QUIZ_QUESTIONS.reduce(
    (acc, q) => (state.quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const activeLesson = useMemo(
    () =>
      CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) ||
      CURRICULUM_MODULES[0],
    [selectedModuleId]
  );

  const netLedgerMinor = state.ledgerEntries.reduce((sum, entry) => {
    return (
      sum +
      convertMinorUnitsInteger(
        entry.amountMinorUnits,
        entry.currency,
        state.baseCurrency,
        state.fxRates.ratesPerUsdScaled
      )
    );
  }, 0);

  const navigateTo = (view: ActiveView, panel?: DashboardPanel) => {
    setActiveView(view);
    if (panel) {
      setDashboardPanel(panel);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="obsidian-canvas relative min-h-screen flex flex-col text-white">
      {showIntro && <IntroSplash onComplete={() => setShowIntro(false)} />}

      {/* Pure Black & White Live Candlestick & Perspective Grid Backdrop */}
      <ObsidianMarketBackdrop />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/15 bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Clean Brand Lockup */}
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
          >
            {!logoLoadError ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-white p-0.5 overflow-hidden shrink-0">
                <img
                  src={HIVERLAND_LOGO_SRC}
                  alt="Hiverland Hexagon Mark"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoLoadError(true)}
                  className="h-full w-full object-contain"
                />
              </span>
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white font-display text-xs font-extrabold text-black shrink-0">
                H
              </span>
            )}
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white group-hover:text-neutral-300 transition-colors">
              HIVERLAND
            </span>
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'game', label: 'Demo Game' },
                { id: 'skill-tree', label: 'Skill Tree' },
                { id: 'rooms', label: 'Live Rooms' },
                { id: 'dashboard', label: 'Dashboard' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeView === item.id
                    ? 'border-white text-white font-semibold'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <motion.button
              type="button"
              onClick={() =>
                navigateTo(activeView === 'game' ? 'dashboard' : 'game')
              }
              whileHover={prefersReduced ? undefined : { scale: 1.03 }}
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="liquid-btn-primary rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0"
            >
              {activeView === 'game' ? 'Student Dashboard' : 'Play Demo Game'}
            </motion.button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-white/10 px-4 py-1.5">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'game', label: 'Demo Game' },
              { id: 'skill-tree', label: 'Skill Tree' },
              { id: 'rooms', label: 'Live Rooms' },
              { id: 'dashboard', label: 'Dashboard' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                activeView === item.id
                  ? 'bg-white text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Non-intrusive Room/Call Status Toast */}
      {(hub.statusMessage || hub.errorBanner) && (
        <div className="fixed bottom-20 right-5 z-40 flex flex-col gap-2 max-w-sm">
          {hub.statusMessage && (
            <div className="glass-surface rounded-xl px-4 py-3 text-xs font-medium text-white border-white/35">
              {hub.statusMessage}
            </div>
          )}
          {hub.errorBanner && (
            <div className="glass-surface rounded-xl px-4 py-3 text-xs font-semibold text-white border-white/60 bg-black/95">
              {hub.errorBanner}
            </div>
          )}
        </div>
      )}

      {/* Main Content Stage */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <AnimatePresence mode="wait">
          {activeView === 'overview' && (
            <motion.div
              key="view-overview"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-10"
            >
              {/* Monochrome Tactile Hero Split */}
              <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300">
                    <span>HIVERLAND</span>
                    <span aria-hidden="true">·</span>
                    <span>Developed by the Hiverland Team</span>
                    <span aria-hidden="true">·</span>
                    <span>Founded by Ndugga Sharif</span>
                  </div>

                  <h1
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
                    className="font-display font-extrabold tracking-tight text-white leading-[1.06] [text-wrap:balance]"
                  >
                    Real-Time Trading Simulation, Live Guide & AI Helper
                  </h1>

                  <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-2xl">
                    Built in pure black-and-white frosted glass. Play the live-ticking simulation demo trade game with a real-time guide and AI helper, master the interactive skill tree, or collaborate inside live multi-window rooms.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <motion.button
                      type="button"
                      onClick={() => navigateTo('game')}
                      whileHover={prefersReduced ? undefined : { scale: 1.03 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      className="liquid-btn-primary rounded-xl px-5 py-3 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Activity className="h-4 w-4" />
                      <span>Play Real-Time Demo Game</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={() => navigateTo('skill-tree')}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      className="liquid-btn rounded-xl px-5 py-3 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <GitBranch className="h-4 w-4" />
                      <span>Explore Skill Tree</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={() => setShowIntro(true)}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      className="liquid-btn rounded-xl px-4 py-3 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Watch Intro</span>
                    </motion.button>
                  </div>
                </div>

                {/* Right 5 Columns: Hiverland Hexagon Showcase + Live Path Card */}
                <div className="lg:col-span-5">
                  <TactileGlassCard
                    accent="neutral"
                    interactive
                    onClick={() => navigateTo('game')}
                    className="p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="flex items-center gap-4 border-b border-white/15 pb-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white p-2 shadow-[0_0_32px_rgba(255,255,255,0.2)]">
                        {!logoLoadError ? (
                          <img
                            src={HIVERLAND_LOGO_SRC}
                            alt="Hiverland Hexagon Mark"
                            referrerPolicy="no-referrer"
                            onError={() => setLogoLoadError(true)}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="font-display text-3xl font-extrabold text-black">
                            H
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-neutral-400">
                          Active Focus Node
                        </p>
                        <h2 className="font-display text-base sm:text-lg font-bold text-white leading-snug truncate">
                          {activeLesson.number}. {activeLesson.title}
                        </h2>
                        <p className="mt-1 font-mono text-[11px] text-neutral-400">
                          Invite ID {hub.user?.userId || 'HV-....'} · {hub.snapshot.onlineUserIds.length} Live
                        </p>
                      </div>
                    </div>

                    {/* Monochrome Animated Light Beam Preview */}
                    <div className="rounded-xl border border-white/15 bg-black/90 p-4 space-y-2.5">
                      <svg
                        viewBox="0 0 360 88"
                        className="w-full h-20 overflow-visible"
                        aria-hidden="true"
                      >
                        <path
                          d="M 36 44 C 95 44, 115 20, 180 20 C 245 20, 265 44, 324 44"
                          fill="none"
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth="2"
                        />
                        <path
                          d="M 36 44 C 95 44, 115 68, 180 68 C 245 68, 265 44, 324 44"
                          fill="none"
                          stroke="rgba(255,255,255,0.5)"
                          strokeWidth="2.2"
                        />
                        {!prefersReduced && (
                          <motion.path
                            d="M 36 44 C 95 44, 115 68, 180 68 C 245 68, 265 44, 324 44"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2.6"
                            strokeDasharray="16 84"
                            strokeLinecap="round"
                            animate={{ strokeDashoffset: [100, 0] }}
                            transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                          />
                        )}
                        <circle cx="36" cy="44" r="9" fill="#000000" stroke="#ffffff" strokeWidth="2.4" />
                        <circle cx="180" cy="20" r="8" fill="#000000" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" />
                        <circle cx="180" cy="68" r="9" fill="#ffffff" />
                        <circle cx="324" cy="44" r="9" fill="#000000" stroke="#ffffff" strokeWidth="2.4" />
                      </svg>
                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span>Foundations</span>
                        <span>1% Caution</span>
                        <span>Live Demo</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-neutral-400">Path Mastery</span>
                        <span className="font-mono tabular-nums font-semibold text-white">
                          {masteryPct}% ({lessonsDone}/{totalLessons})
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-white transition-all duration-500"
                          style={{ width: `${Math.max(6, masteryPct)}%` }}
                        />
                      </div>
                    </div>
                  </TactileGlassCard>
                </div>
              </section>

              {/* Strict Warnings & Cautions Banner */}
              <StrictCautionsPanel />

              {/* Full-Width 4-Card KPI Strip */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <TactileGlassCard
                  accent="neutral"
                  interactive
                  onClick={() => navigateTo('game')}
                  className="p-5"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>Real-Time Game</span>
                    <Activity className="h-4 w-4 text-white" />
                  </div>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
                    Live Ticks
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Live guide & AI helper inside
                  </p>
                </TactileGlassCard>

                <TactileGlassCard
                  accent="neutral"
                  interactive
                  onClick={() => navigateTo('skill-tree')}
                  className="p-5"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>Skill Tree</span>
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  </div>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
                    {lessonsDone} / {totalLessons}
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Interactive study nodes mastered
                  </p>
                </TactileGlassCard>

                <TactileGlassCard
                  accent="neutral"
                  interactive
                  onClick={() => navigateTo('rooms')}
                  className="p-5"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>Live Rooms</span>
                    <MessageSquare className="h-4 w-4 text-white" />
                  </div>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
                    {hub.snapshot.rooms.length} Active
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Invite IDs, text chat & file sharing
                  </p>
                </TactileGlassCard>

                <TactileGlassCard
                  accent="neutral"
                  interactive
                  onClick={() => navigateTo('dashboard', 'ledger')}
                  className="p-5"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>Ledger Net ({state.baseCurrency})</span>
                    <TrendingUp className="h-4 w-4 text-white" />
                  </div>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
                    {formatMinorUnits(netLedgerMinor, state.baseCurrency, true)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {state.ledgerEntries.length} recorded practice drills
                  </p>
                </TactileGlassCard>
              </section>

              {/* Embedded Interactive Skill Tree */}
              <TradingPathSkillTree
                completedModuleIds={state.completedModuleIds}
                selectedModuleId={selectedModuleId}
                onSelectModule={(id) => setSelectedModuleId(id)}
                onToggleCompleted={toggleModuleCompleted}
                onOpenSimulator={() => navigateTo('game')}
                onOpenCalculator={() => navigateTo('dashboard', 'ledger')}
              />

              {/* Bottom Tactile Shortcut Grid */}
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <TactileGlassCard
                    accent="neutral"
                    interactive
                    onClick={() => navigateTo('game')}
                    className="p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <span className="font-mono text-xs text-neutral-400">
                        01. Real-Time Demo Trade Game
                      </span>
                      <h3 className="font-display text-xl font-bold text-white">
                        Practice Live Candle Execution & AI Guidance
                      </h3>
                      <p className="text-sm text-neutral-300 leading-relaxed">
                        Test entries, SL-to-breakeven discipline, and 1% risk caps on a live-ticking monochrome feed with instant AI Helper coaching.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <span>Launch Demo Trade Game</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </TactileGlassCard>
                </div>

                <div className="lg:col-span-3">
                  <TactileGlassCard
                    accent="neutral"
                    interactive
                    onClick={() => navigateTo('dashboard', 'ledger')}
                    className="p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <Calculator className="h-5 w-5 text-white" />
                      <h3 className="font-display text-lg font-bold text-white">
                        1% Position Sizer
                      </h3>
                      <p className="text-xs text-neutral-300 leading-relaxed">
                        Compute exact lot sizes and unit exposure before entering any drill.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <span>Open Calculator</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </TactileGlassCard>
                </div>

                <div className="lg:col-span-3">
                  <TactileGlassCard
                    accent="neutral"
                    interactive
                    onClick={() => navigateTo('dashboard', 'quiz')}
                    className="p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <Layers className="h-5 w-5 text-white" />
                      <h3 className="font-display text-lg font-bold text-white">
                        Quiz ({quizCorrect}/{BEGINNER_QUIZ_QUESTIONS.length})
                      </h3>
                      <p className="text-xs text-neutral-300 leading-relaxed">
                        Test market literacy, candlesticks, and risk discipline anytime.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <span>Open Quiz</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </TactileGlassCard>
                </div>
              </section>
            </motion.div>
          )}

          {activeView === 'game' && (
            <motion.div
              key="view-game"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <RealtimeTradeGame
                completedLessons={lessonsDone}
                totalLessons={totalLessons}
                baseCurrency={state.baseCurrency}
                onLogToMatrix={addLedgerEntry}
                onNavigate={(view) => navigateTo(view)}
              />
            </motion.div>
          )}

          {activeView === 'skill-tree' && (
            <motion.div
              key="view-skill-tree"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <TradingPathSkillTree
                completedModuleIds={state.completedModuleIds}
                selectedModuleId={selectedModuleId}
                onSelectModule={(id) => setSelectedModuleId(id)}
                onToggleCompleted={toggleModuleCompleted}
                onOpenSimulator={() => navigateTo('game')}
                onOpenCalculator={() => navigateTo('dashboard', 'ledger')}
              />
            </motion.div>
          )}

          {activeView === 'rooms' && (
            <motion.div
              key="view-rooms"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <StrictCautionsPanel compact />
              <LiveWorkspaceHub
                user={hub.user}
                snapshot={hub.snapshot}
                wsConnected={hub.wsConnected}
                initialInviteTarget={hub.initialInviteTarget}
                onUpdateHandle={hub.updateHandle}
                onUploadFile={hub.uploadSharedFile}
                onSendMessage={hub.sendMessage}
                onToggleReaction={hub.toggleReaction}
                onCreateRoom={hub.createRoom}
                onScheduleMeeting={hub.scheduleMeeting}
                onSetMeetingStatus={hub.setMeetingStatus}
                onJoinMeeting={hub.joinMeeting}
                onSendInvite={hub.sendInvite}
                onLogIdeaToMatrix={addLedgerEntry}
              />
            </motion.div>
          )}

          {activeView === 'dashboard' && (
            <motion.div
              key="view-dashboard"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              <TactileGlassCard accent="neutral" tiltStrength={1.6} className="p-6 sm:p-8">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      <span>Hiverland Dashboard</span>
                      <span aria-hidden="true">·</span>
                      <span>Local Browser Persistence</span>
                    </div>
                    <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-white">
                      Performance Ledger, Risk Sizing & Progress
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-black/85 p-1 self-start">
                    {(
                      [
                        { id: 'ledger', label: 'Ledger & Risk' },
                        { id: 'quiz', label: 'Knowledge Check' },
                        { id: 'notes', label: 'Checklist & Notes' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDashboardPanel(tab.id)}
                        className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          dashboardPanel === tab.id
                            ? 'liquid-btn-primary'
                            : 'text-neutral-300 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </TactileGlassCard>

              <StrictCautionsPanel compact />

              {dashboardPanel === 'ledger' && (
                <div className="space-y-8">
                  <TrackingMatrix
                    activeSchemaProfile={state.activeSchemaProfile}
                    customColumns={state.customColumns}
                    baseCurrency={state.baseCurrency}
                    fxRates={state.fxRates}
                    entries={state.ledgerEntries}
                    onSelectSchemaProfile={setSchemaProfile}
                    onAddCustomColumn={addCustomColumn}
                    onRemoveCustomColumn={removeCustomColumn}
                    onChangeBaseCurrency={setBaseCurrency}
                    onUpdateFxRate={updateFxRate}
                    onResetFxRates={resetFxRates}
                    onAddEntry={addLedgerEntry}
                    onDeleteEntry={deleteLedgerEntry}
                  />

                  <PositionCalculator
                    onSaveToNotes={addNote}
                    onLogToMatrix={addLedgerEntry}
                  />
                </div>
              )}

              {dashboardPanel === 'quiz' && (
                <KnowledgeCheck
                  quizAnswers={state.quizAnswers}
                  onSelectAnswer={setQuizAnswer}
                  onResetQuiz={resetQuiz}
                />
              )}

              {dashboardPanel === 'notes' && (
                <ProgressWorkspace
                  completedModuleIds={state.completedModuleIds}
                  quizAnswers={state.quizAnswers}
                  checklist={state.checklist}
                  notes={state.notes}
                  onToggleChecklist={toggleChecklistItem}
                  onAddChecklistItem={addChecklistItem}
                  onRemoveChecklistItem={removeChecklistItem}
                  onAddNote={addNote}
                  onUpdateNote={updateNote}
                  onDeleteNote={deleteNote}
                  onExportJson={exportStudyDataJson}
                  onResetAll={resetStudyProgress}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Strict Educational Footer */}
      <footer className="relative z-10 border-t border-white/15 bg-black/90 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3 max-w-3xl">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              <p className="text-xs text-neutral-400 leading-relaxed">
                <strong className="font-semibold text-white">Strict Caution & Disclaimer: </strong>
                Hiverland is strictly an educational simulation, live collaboration, and study platform. Trading financial markets involves severe risk of capital loss; never treat simulated tools or AI Helper outputs as financial advice.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400 shrink-0">
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                <Play className="h-3 w-3" />
                <span>Replay Intro</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('game')}
                className="hover:text-white transition-colors"
              >
                Demo Game
              </button>
              <button
                type="button"
                onClick={() => navigateTo('skill-tree')}
                className="hover:text-white transition-colors"
              >
                Skill Tree
              </button>
              <button
                type="button"
                onClick={() => navigateTo('rooms')}
                className="hover:text-white transition-colors"
              >
                Live Rooms
              </button>
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="hover:text-white transition-colors"
              >
                Dashboard
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs text-neutral-500">
            <span>© 2026 Hiverland. All rights reserved.</span>
            <span>Developed by the Hiverland Team · Founded by Ndugga Sharif</span>
          </div>
        </div>
      </footer>

      {/* Floating, Pulsing Hiverland AI Helper Core */}
      <AiMentorCore
        userId={hub.user?.userId}
        handle={hub.user?.handle}
        activeLessonTitle={`${activeLesson.number}. ${activeLesson.title}`}
        completedLessons={lessonsDone}
        totalLessons={totalLessons}
        matrixCount={state.ledgerEntries.length}
        baseCurrency={state.baseCurrency}
      />
    </div>
  );
}
