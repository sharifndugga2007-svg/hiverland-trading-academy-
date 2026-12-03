import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Circle,
  X,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../data/curriculum';
import { CurriculumModule, CurriculumTierId } from '../types/academy';
import { InteractiveDiagram } from './InteractiveDiagrams';

interface RoadmapSectionProps {
  completedModuleIds: string[];
  onToggleCompleted: (moduleId: string) => void;
  onOpenCalculator: () => void;
}

export const RoadmapSection: React.FC<RoadmapSectionProps> = ({
  completedModuleIds,
  onToggleCompleted,
  onOpenCalculator,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | CurriculumTierId>('all');
  const [activeLesson, setActiveLesson] = useState<CurriculumModule | null>(null);

  const beginnerModules = CURRICULUM_MODULES.filter((m) => m.tier === 'beginner');
  const intermediateModules = CURRICULUM_MODULES.filter((m) => m.tier === 'intermediate');
  const advancedModules = CURRICULUM_MODULES.filter((m) => m.tier === 'pro');

  const tiers: {
    id: CurriculumTierId;
    title: string;
    subtitle: string;
    modules: CurriculumModule[];
  }[] = [
    {
      id: 'beginner',
      title: 'Part 01. Foundation Basics',
      subtitle: 'Build core market literacy, session awareness, and 1% risk discipline.',
      modules: beginnerModules,
    },
    {
      id: 'intermediate',
      title: 'Part 02. Structure & Levels',
      subtitle: 'Map market structure, key liquidity zones, and structured journaling habits.',
      modules: intermediateModules,
    },
    {
      id: 'pro',
      title: 'Part 03. Execution & Case Studies',
      subtitle: 'Confirmation models, risk-to-reward management, top-down prep, and full breakdowns.',
      modules: advancedModules,
    },
  ];

  const visibleTiers =
    tierFilter === 'all' ? tiers : tiers.filter((t) => t.id === tierFilter);

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-neutral-800 pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-neutral-400">
            Hiverland Learning Hub · All 12 Lessons Open & Free
          </p>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Step-by-Step Trading Learning Hub
          </h2>
          <p className="mt-2 text-sm sm:text-base text-neutral-400 leading-relaxed">
            Every lesson is completely open—from market fundamentals and interactive diagrams to structure mapping and real case studies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-black/70 p-1.5 border border-white/15 self-start">
          {(
            [
              { id: 'all', label: 'All Lessons' },
              { id: 'beginner', label: 'Foundation' },
              { id: 'intermediate', label: 'Structure' },
              { id: 'pro', label: 'Advanced' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTierFilter(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all ${
                tierFilter === tab.id
                  ? 'liquid-btn-primary font-semibold'
                  : 'liquid-btn'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-12">
        {visibleTiers.map((tier) => (
          <div key={tier.id} className="space-y-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white">{tier.title}</h3>
                <p className="mt-1 text-sm text-neutral-400">{tier.subtitle}</p>
              </div>
              <span className="text-xs font-mono tabular-nums text-neutral-400 shrink-0">
                {tier.modules.length} Open Lessons
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {tier.modules.map((mod) => {
                const isDone = completedModuleIds.includes(mod.id);

                return (
                  <article
                    key={mod.id}
                    className={`liquid-glass flex flex-col justify-between rounded-2xl p-6 transition-all ${
                      isDone ? 'border-white/50' : 'hover:border-white/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-neutral-400">
                        <span className="font-mono tabular-nums">
                          Lesson {mod.number} · {mod.duration}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isDone ? 'text-white' : 'text-neutral-200'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5" />
                          )}
                          <span>{isDone ? 'Completed' : 'Open'}</span>
                        </span>
                      </div>

                      <h4 className="mt-3 text-lg font-semibold text-white">{mod.title}</h4>
                      <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
                        {mod.summary}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-neutral-800 pt-4">
                        {mod.outcomes.map((outcome, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-neutral-300 leading-relaxed"
                          >
                            <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
                            <span>{outcome}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => setActiveLesson(mod)}
                        className="liquid-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        <span>Open Study Lesson</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompleted(mod.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                          isDone ? 'liquid-btn-primary font-semibold' : 'liquid-btn'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span>{isDone ? 'Completed' : 'Mark Complete'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Full Lesson Reader Modal */}
      {activeLesson && activeLesson.fullLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-neutral-800 bg-black p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-800 pb-5">
              <div>
                <p className="text-xs font-mono tabular-nums text-neutral-400">
                  Lesson {activeLesson.number} · {activeLesson.duration}
                </p>
                <h3 id="lesson-modal-title" className="mt-1.5 text-2xl font-bold text-white">
                  {activeLesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                aria-label="Close lesson reader"
                className="rounded-lg border border-neutral-800 p-2 text-neutral-400 hover:border-white hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-8">
              {activeLesson.diagramKey && (
                <InteractiveDiagram diagramKey={activeLesson.diagramKey} />
              )}

              <div className="space-y-6">
                {activeLesson.fullLesson.sections.map((sec, i) => (
                  <div key={i} className="space-y-2">
                    <h4 className="text-lg font-semibold text-white">{sec.heading}</h4>
                    <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-[72ch]">
                      {sec.body}
                    </p>
                    {sec.keyPoint && (
                      <p className="mt-2 rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-xs sm:text-sm text-neutral-200">
                        <strong className="font-semibold text-white">Key Principle: </strong>
                        {sec.keyPoint}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-neutral-800 pt-6">
                <h4 className="text-sm font-semibold text-white">Core Study Takeaways</h4>
                <ul className="mt-3 space-y-2">
                  {activeLesson.fullLesson.takeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-neutral-400">
                  Next step: {activeLesson.fullLesson.actionPrompt}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleCompleted(activeLesson.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    completedModuleIds.includes(activeLesson.id)
                      ? 'bg-white text-black hover:bg-neutral-200'
                      : 'border border-neutral-600 bg-neutral-950 text-white hover:border-white'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {completedModuleIds.includes(activeLesson.id)
                      ? 'Lesson Completed'
                      : 'Mark Lesson Completed'}
                  </span>
                </button>

                {(activeLesson.id === 'beg-04' ||
                  activeLesson.id === 'beg-05' ||
                  activeLesson.id === 'pro-01' ||
                  activeLesson.id === 'pro-02') && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLesson(null);
                      onOpenCalculator();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:border-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Calculator className="h-4 w-4" />
                    <span>Open Position Size Calculator</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="rounded-lg border border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-300 hover:border-white hover:text-white transition-colors"
              >
                Close Reader
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
