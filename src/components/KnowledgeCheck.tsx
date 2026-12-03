import React from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { BEGINNER_QUIZ_QUESTIONS } from '../data/curriculum';
import { TactileGlassCard } from './TactileGlassCard';

interface KnowledgeCheckProps {
  quizAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onResetQuiz: () => void;
}

export const KnowledgeCheck: React.FC<KnowledgeCheckProps> = ({
  quizAnswers,
  onSelectAnswer,
  onResetQuiz,
}) => {
  const totalQuestions = BEGINNER_QUIZ_QUESTIONS.length;
  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = BEGINNER_QUIZ_QUESTIONS.reduce((acc, q) => {
    return quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
  }, 0);

  return (
    <TactileGlassCard accent="cyan" tiltStrength={1.8} className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="font-mono text-xs text-neutral-400">
            Interactive Assessment · Beginner Foundation
          </p>
          <h3 className="font-display mt-1 text-xl font-bold text-white">
            Quick Knowledge Check
          </h3>
          <p className="mt-1 text-sm text-neutral-300">
            Test your grasp of order mechanics, sessions, candlesticks, and 1% risk math with instant explanations.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-neutral-400">Current Score</p>
            <p className="font-mono tabular-nums text-lg font-bold text-white">
              {correctCount} / {totalQuestions}
              <span className="ml-2 text-xs font-normal text-neutral-400">
                ({answeredCount} answered)
              </span>
            </p>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={onResetQuiz}
              className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retake</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {BEGINNER_QUIZ_QUESTIONS.map((q, qIdx) => {
          const selected = quizAnswers[q.id];
          const isAnswered = selected !== undefined;
          const isCorrect = selected === q.correctIndex;

          return (
            <article
              key={q.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-black p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                  <span className="font-mono tabular-nums">
                    Question 0{qIdx + 1} · {q.topic}
                  </span>
                  {isAnswered ? (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect ? 'text-white' : 'text-neutral-400'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      <span>{isCorrect ? 'Correct' : 'Review Concept'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-neutral-500">
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Unanswered</span>
                    </span>
                  )}
                </div>

                <h4 className="mt-2.5 text-sm sm:text-base font-semibold text-white leading-snug">
                  {q.question}
                </h4>

                <div className="mt-4 space-y-2">
                  {q.options.map((option, optIdx) => {
                    const isThisSelected = selected === optIdx;
                    const isThisCorrect = optIdx === q.correctIndex;

                    let optionStyle =
                      'border-white/15 bg-black text-neutral-300 hover:border-white hover:text-white';
                    if (isAnswered) {
                      if (isThisCorrect) {
                        optionStyle =
                          'border-white bg-white text-black font-semibold';
                      } else if (isThisSelected && !isThisCorrect) {
                        optionStyle =
                          'border-neutral-500 bg-neutral-900 text-neutral-300 line-through';
                      } else {
                        optionStyle =
                          'border-white/10 bg-black text-neutral-500';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => onSelectAnswer(q.id, optIdx)}
                        className={`w-full flex items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors ${optionStyle}`}
                      >
                        <span className="font-mono tabular-nums text-xs opacity-75 mt-0.5">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{option}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAnswered && (
                <div className="mt-4 border-t border-neutral-800 pt-3 text-xs text-neutral-300 leading-relaxed">
                  <span className="font-semibold text-white">Explanation: </span>
                  {q.explanation}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </TactileGlassCard>
  );
};
