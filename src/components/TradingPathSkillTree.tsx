import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  CircleDot,
  Sparkles,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../data/curriculum';
import type { CurriculumModule } from '../types/academy';
import { InteractiveDiagram } from './InteractiveDiagrams';
import { TactileGlassCard } from './TactileGlassCard';

interface SkillNodeMeta {
  id: string;
  x: number;
  y: number;
  parents: string[];
  shortTitle: string;
  stageLabel: string;
}

const SKILL_NODES: SkillNodeMeta[] = [
  {
    id: 'beg-01',
    x: 11,
    y: 28,
    parents: [],
    shortTitle: 'Fundamentals & Orders',
    stageLabel: 'Foundation',
  },
  {
    id: 'beg-02',
    x: 11,
    y: 72,
    parents: [],
    shortTitle: 'Pairs & Sessions',
    stageLabel: 'Foundation',
  },
  {
    id: 'beg-03',
    x: 36,
    y: 20,
    parents: ['beg-01', 'beg-02'],
    shortTitle: 'Candlestick Anatomy',
    stageLabel: 'Price Action',
  },
  {
    id: 'beg-04',
    x: 36,
    y: 50,
    parents: ['beg-01', 'beg-02'],
    shortTitle: '1% Risk Discipline',
    stageLabel: 'Protection',
  },
  {
    id: 'beg-05',
    x: 36,
    y: 80,
    parents: ['beg-02'],
    shortTitle: 'Routine & Expectancy',
    stageLabel: 'Process',
  },
  {
    id: 'int-01',
    x: 62,
    y: 20,
    parents: ['beg-03'],
    shortTitle: 'Market Structure',
    stageLabel: 'Structure',
  },
  {
    id: 'int-02',
    x: 62,
    y: 50,
    parents: ['beg-03', 'beg-04'],
    shortTitle: 'Key Levels & Liquidity',
    stageLabel: 'Structure',
  },
  {
    id: 'int-03',
    x: 62,
    y: 80,
    parents: ['beg-04', 'beg-05'],
    shortTitle: 'Trade Journaling',
    stageLabel: 'Review',
  },
  {
    id: 'pro-01',
    x: 87,
    y: 14,
    parents: ['int-01', 'int-02'],
    shortTitle: 'Execution Models',
    stageLabel: 'Mastery',
  },
  {
    id: 'pro-02',
    x: 87,
    y: 38,
    parents: ['int-02'],
    shortTitle: 'Asymmetric R:R',
    stageLabel: 'Mastery',
  },
  {
    id: 'pro-03',
    x: 87,
    y: 62,
    parents: ['int-02', 'int-03'],
    shortTitle: 'Top-Down Review',
    stageLabel: 'Mastery',
  },
  {
    id: 'pro-04',
    x: 87,
    y: 86,
    parents: ['int-03'],
    shortTitle: 'Case Studies',
    stageLabel: 'Mastery',
  },
];

interface TradingPathSkillTreeProps {
  completedModuleIds: string[];
  selectedModuleId: string;
  onSelectModule: (moduleId: string) => void;
  onToggleCompleted: (moduleId: string) => void;
  onOpenSimulator: () => void;
  onOpenCalculator: () => void;
}

export const TradingPathSkillTree: React.FC<TradingPathSkillTreeProps> = ({
  completedModuleIds,
  selectedModuleId,
  onSelectModule,
  onToggleCompleted,
  onOpenSimulator,
  onOpenCalculator,
}) => {
  const prefersReduced = useReducedMotion();

  const moduleMap = useMemo(() => {
    const map = new Map<string, CurriculumModule>();
    for (const m of CURRICULUM_MODULES) {
      map.set(m.id, m);
    }
    return map;
  }, []);

  const nodeMap = useMemo(() => {
    const map = new Map<string, SkillNodeMeta>();
    for (const n of SKILL_NODES) {
      map.set(n.id, n);
    }
    return map;
  }, []);

  const edges = useMemo(() => {
    const list: { from: SkillNodeMeta; to: SkillNodeMeta; id: string }[] = [];
    for (const node of SKILL_NODES) {
      for (const pId of node.parents) {
        const parent = nodeMap.get(pId);
        if (parent) {
          list.push({ id: `${pId}->${node.id}`, from: parent, to: node });
        }
      }
    }
    return list;
  }, [nodeMap]);

  const activeModule =
    moduleMap.get(selectedModuleId) || CURRICULUM_MODULES[0];
  const isActiveCompleted = completedModuleIds.includes(activeModule.id);

  const isNodeReady = (node: SkillNodeMeta): boolean => {
    if (completedModuleIds.includes(node.id)) return false;
    if (node.parents.length === 0) return true;
    return node.parents.some((p) => completedModuleIds.includes(p));
  };

  const completedCount = completedModuleIds.length;
  const totalCount = CURRICULUM_MODULES.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-white/15 pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-neutral-300">
            Hiverland Learning Path · {completedCount} of {totalCount} Mastered ({progressPct}%)
          </p>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Interactive Trading Skill Tree
          </h2>
          <p className="mt-2 text-sm sm:text-base text-neutral-300 leading-relaxed">
            Click any glowing node to study the lesson, experiment with interactive black-and-white diagrams, and unlock your path step-by-step.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-300 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_10px_#ffffff]" />
            <span>Mastered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-black" />
            <span>Ready Next</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-neutral-500 bg-neutral-900" />
            <span>Open Study</span>
          </span>
        </div>
      </div>

      {/* Desktop Skill Tree Graph */}
      <TactileGlassCard accent="neutral" tiltStrength={1.6} className="p-4 sm:p-6">
        <div className="hidden lg:block relative w-full h-[540px] rounded-xl border border-white/15 bg-black/90 overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-3 grid grid-cols-4 px-6 text-center text-[11px] font-medium text-neutral-400">
            <span>01. Foundations</span>
            <span>02. Price & Risk</span>
            <span>03. Structure & Journal</span>
            <span>04. Execution Mastery</span>
          </div>

          <svg
            viewBox="0 0 1000 540"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <filter id="bwBeamGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {edges.map((edge) => {
              const x1 = (edge.from.x / 100) * 1000;
              const y1 = (edge.from.y / 100) * 540;
              const x2 = (edge.to.x / 100) * 1000;
              const y2 = (edge.to.y / 100) * 540;
              const cx1 = x1 + (x2 - x1) * 0.52;
              const cx2 = x2 - (x2 - x1) * 0.52;
              const pathD = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;

              const fromDone = completedModuleIds.includes(edge.from.id);
              const toDone = completedModuleIds.includes(edge.to.id);
              const isSelectedEdge =
                selectedModuleId === edge.to.id || selectedModuleId === edge.from.id;

              return (
                <g key={edge.id}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={
                      isSelectedEdge
                        ? 'rgba(255, 255, 255, 0.42)'
                        : 'rgba(255, 255, 255, 0.14)'
                    }
                    strokeWidth={isSelectedEdge ? 2.2 : 1.4}
                  />

                  {fromDone && (
                    <>
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#ffffff"
                        strokeOpacity={toDone ? 0.85 : 0.45}
                        strokeWidth={toDone ? 2.6 : 1.9}
                        filter="url(#bwBeamGlow)"
                      />
                      {!prefersReduced && (
                        <motion.path
                          d={pathD}
                          fill="none"
                          stroke="#ffffff"
                          strokeOpacity={0.95}
                          strokeWidth="2.4"
                          strokeDasharray="16 84"
                          strokeLinecap="round"
                          animate={{ strokeDashoffset: [100, 0] }}
                          transition={{
                            duration: toDone ? 2.1 : 3.2,
                            repeat: Infinity,
                            ease: 'linear',
                          }}
                        />
                      )}
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {SKILL_NODES.map((node) => {
            const mod = moduleMap.get(node.id);
            if (!mod) return null;
            const isDone = completedModuleIds.includes(node.id);
            const isReady = isNodeReady(node);
            const isSelected = selectedModuleId === node.id;

            return (
              <div
                key={node.id}
                style={{
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-10"
              >
                <motion.button
                  type="button"
                  onClick={() => onSelectModule(node.id)}
                  whileHover={prefersReduced ? undefined : { scale: 1.06, y: -2 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className={`group relative w-44 rounded-xl border px-3 py-2.5 text-left backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isSelected
                      ? 'border-white bg-white text-black shadow-[0_0_28px_rgba(255,255,255,0.4)]'
                      : isDone
                        ? 'border-white/75 bg-neutral-950 text-white shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                        : isReady
                          ? 'border-white/45 bg-black/90 text-white shadow-[0_0_18px_rgba(255,255,255,0.16)]'
                          : 'border-white/15 bg-black/85 text-neutral-300 hover:border-white/35'
                  }`}
                >
                  {!prefersReduced && (isReady || isSelected) && (
                    <motion.span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-xl border border-white/45"
                      animate={{ opacity: [0.75, 0.15, 0.75], scale: [1, 1.03, 1] }}
                      transition={{
                        duration: 2.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-semibold ${
                        isSelected ? 'text-neutral-700' : 'text-neutral-400'
                      }`}
                    >
                      {mod.number} · {node.stageLabel}
                    </span>
                    {isDone ? (
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-black' : 'text-white'
                        }`}
                      />
                    ) : isReady ? (
                      <CircleDot
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-black' : 'text-white'
                        }`}
                      />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-neutral-600" />
                    )}
                  </div>

                  <p
                    className={`mt-1 text-xs font-semibold leading-snug line-clamp-2 ${
                      isSelected ? 'text-black' : 'text-white'
                    }`}
                  >
                    {node.shortTitle}
                  </p>
                </motion.button>
              </div>
            );
          })}
        </div>

        {/* Tablet / Mobile Connected Path Grid */}
        <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SKILL_NODES.map((node) => {
            const mod = moduleMap.get(node.id);
            if (!mod) return null;
            const isDone = completedModuleIds.includes(node.id);
            const isReady = isNodeReady(node);
            const isSelected = selectedModuleId === node.id;

            return (
              <motion.button
                key={node.id}
                type="button"
                onClick={() => onSelectModule(node.id)}
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-white bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.28)]'
                    : isDone
                      ? 'border-white/55 bg-neutral-950 text-white'
                      : isReady
                        ? 'border-white/35 bg-black text-white'
                        : 'border-white/15 bg-black/80 text-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] ${
                      isSelected ? 'text-neutral-700' : 'text-neutral-400'
                    }`}
                  >
                    Node {mod.number} · {node.stageLabel}
                  </span>
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mastered
                    </span>
                  ) : isReady ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                      <CircleDot className="h-3.5 w-3.5" />
                      Ready
                    </span>
                  ) : (
                    <span className="text-[11px] opacity-65">Open</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-semibold">{mod.title}</p>
              </motion.button>
            );
          })}
        </div>
      </TactileGlassCard>

      {/* Active Node Lesson Inspector */}
      <TactileGlassCard accent="neutral" tiltStrength={2} className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 border-b border-white/15 pb-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <span className="font-mono text-white">
                Node {activeModule.number}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{activeModule.tier}</span>
              <span aria-hidden="true">·</span>
              <span>{activeModule.duration}</span>
              <span aria-hidden="true">·</span>
              <span className={isActiveCompleted ? 'text-white font-semibold' : 'text-neutral-300'}>
                {isActiveCompleted ? 'Mastered' : 'In Progress'}
              </span>
            </div>

            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              {activeModule.title}
            </h3>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {activeModule.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              onClick={() => onToggleCompleted(activeModule.id)}
              whileHover={prefersReduced ? undefined : { scale: 1.02 }}
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap ${
                isActiveCompleted ? 'liquid-btn-primary' : 'liquid-btn'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isActiveCompleted ? 'Lesson Mastered' : 'Mark Lesson Completed'}
              </span>
            </motion.button>

            <motion.button
              type="button"
              onClick={onOpenSimulator}
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              className="liquid-btn rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5 text-white" />
              <span>Practice in Demo Game</span>
            </motion.button>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {activeModule.diagramKey && (
            <div>
              <InteractiveDiagram diagramKey={activeModule.diagramKey} />
            </div>
          )}

          {activeModule.fullLesson && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-5">
                {activeModule.fullLesson.sections.map((section) => (
                  <div
                    key={section.heading}
                    className="rounded-xl border border-white/15 bg-black/80 p-5 space-y-2"
                  >
                    <h4 className="font-display text-base font-semibold text-white">
                      {section.heading}
                    </h4>
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      {section.body}
                    </p>
                    {section.keyPoint && (
                      <p className="pt-2 border-t border-white/10 text-xs font-semibold text-white">
                        Key Principle: {section.keyPoint}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-xl border border-white/15 bg-black/80 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <BookOpen className="h-4 w-4" />
                    <span>Core Takeaways</span>
                  </div>
                  <ul className="space-y-2.5 text-xs text-neutral-300 leading-relaxed">
                    {activeModule.fullLesson.takeaways.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/25 bg-neutral-950 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-white" />
                    <span>Action Drill</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    {activeModule.fullLesson.actionPrompt}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenCalculator}
                    className="liquid-btn w-full rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Calculator className="h-3.5 w-3.5 text-white" />
                      <span>Open Position Calculator</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </TactileGlassCard>
    </section>
  );
};
