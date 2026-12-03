import React, { useState } from 'react';
import {
  CheckSquare,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { BEGINNER_QUIZ_QUESTIONS, CURRICULUM_MODULES } from '../data/curriculum';
import { ChecklistItem, SessionNote } from '../types/academy';
import { TactileGlassCard } from './TactileGlassCard';

interface ProgressWorkspaceProps {
  completedModuleIds: string[];
  quizAnswers: Record<string, number>;
  checklist: ChecklistItem[];
  notes: SessionNote[];
  onToggleChecklist: (id: string) => void;
  onAddChecklistItem: (text: string) => void;
  onRemoveChecklistItem: (id: string) => void;
  onAddNote: (title: string, content: string) => void;
  onUpdateNote: (id: string, title: string, content: string) => void;
  onDeleteNote: (id: string) => void;
  onExportJson: () => string;
  onResetAll: () => void;
}

export const ProgressWorkspace: React.FC<ProgressWorkspaceProps> = ({
  completedModuleIds,
  quizAnswers,
  checklist,
  notes,
  onToggleChecklist,
  onAddChecklistItem,
  onRemoveChecklistItem,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onExportJson,
  onResetAll,
}) => {
  const [newTask, setNewTask] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalModules = CURRICULUM_MODULES.length;
  const completedCount = completedModuleIds.length;
  const quizCorrect = BEGINNER_QUIZ_QUESTIONS.reduce(
    (acc, q) => (quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const checklistDone = checklist.filter((c) => c.completed).length;

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onAddChecklistItem(newTask);
    setNewTask('');
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim() && !noteTitle.trim()) return;
    if (editingNoteId) {
      onUpdateNote(editingNoteId, noteTitle, noteBody);
      setEditingNoteId(null);
    } else {
      onAddNote(noteTitle, noteBody);
    }
    setNoteTitle('');
    setNoteBody('');
  };

  const handleStartEdit = (note: SessionNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteBody(note.content);
  };

  const handleDownloadStudyExport = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-path-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-neutral-800 pb-6">
        <div>
          <p className="text-xs font-medium text-neutral-400">
            Local Study Workspace · Saved in Browser Storage
          </p>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            My Study Progress & Session Notes
          </h2>
          <p className="mt-2 text-sm text-neutral-300 max-w-2xl">
            Track completed lessons, maintain your trading discipline checklist, and save session notes locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadStudyExport}
            className="liquid-btn inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Study Data</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="liquid-btn inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/40 bg-black/80 px-3 py-1.5">
              <span className="text-xs text-white">Clear all local progress?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="liquid-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-neutral-400 hover:text-white px-1.5"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <TactileGlassCard accent="neutral" tiltStrength={4} className="p-5">
          <p className="text-xs text-neutral-400">Lessons Completed</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-white">
            {completedCount} / {totalModules}
          </p>
          <p className="mt-1 text-xs text-neutral-400">Skill tree nodes</p>
        </TactileGlassCard>

        <TactileGlassCard accent="neutral" tiltStrength={4} className="p-5">
          <p className="text-xs text-neutral-400">Knowledge Check</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-white">
            {quizCorrect} / {BEGINNER_QUIZ_QUESTIONS.length}
          </p>
          <p className="mt-1 text-xs text-neutral-400">Verified answers</p>
        </TactileGlassCard>

        <TactileGlassCard accent="neutral" tiltStrength={4} className="p-5">
          <p className="text-xs text-neutral-400">Study Checklist</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-white">
            {checklistDone} / {checklist.length}
          </p>
          <p className="mt-1 text-xs text-neutral-400">Discipline milestones</p>
        </TactileGlassCard>

        <TactileGlassCard accent="neutral" tiltStrength={4} className="p-5">
          <p className="text-xs text-neutral-400">Session Notes</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-white">
            {notes.length}
          </p>
          <p className="mt-1 text-xs text-neutral-400">Saved locally</p>
        </TactileGlassCard>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5">
          <TactileGlassCard accent="emerald" tiltStrength={2} className="p-6">
          <h3 className="text-lg font-semibold text-white">Study Readiness Checklist</h3>
          <p className="mt-1 text-xs text-neutral-400">
            Check off each daily habit as you practice and review setups.
          </p>

          <ul className="mt-5 space-y-2.5">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-neutral-800 bg-black px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleChecklist(item.id)}
                  className="flex items-start gap-3 text-left flex-1"
                >
                  {item.completed ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                  )}
                  <span
                    className={`text-xs sm:text-sm leading-snug ${
                      item.completed ? 'text-neutral-500 line-through' : 'text-neutral-200'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
                {item.isCustom && (
                  <button
                    type="button"
                    onClick={() => onRemoveChecklistItem(item.id)}
                    aria-label="Delete custom checklist item"
                    className="text-neutral-500 hover:text-white p-0.5 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddChecklist} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add custom study milestone..."
              className="flex-1 rounded-lg border border-neutral-700 bg-black px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="liquid-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
          </TactileGlassCard>
        </div>

        <div className="lg:col-span-7">
          <TactileGlassCard accent="cyan" tiltStrength={2} className="p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Session Notes & Observations</h3>
            <p className="mt-1 text-xs text-neutral-400">
              Record chart observations, max daily loss rules, or saved calculator setups.
            </p>
          </div>

          <form onSubmit={handleSaveNote} className="space-y-3 border-b border-neutral-800 pb-6">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Session title (e.g., London Open EUR/USD Observation)"
              className="w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <textarea
              rows={4}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Write your market observations, risk math, or lesson takeaways..."
              className="w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              {editingNoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteTitle('');
                    setNoteBody('');
                  }}
                  className="rounded-lg border border-neutral-700 px-3.5 py-2 text-xs text-neutral-300 hover:border-white hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                className="liquid-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                {editingNoteId ? 'Update Note' : 'Save Session Note'}
              </button>
            </div>
          </form>

          {notes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-neutral-800 bg-black p-8 text-center">
              <FileText className="mx-auto h-7 w-7 text-neutral-600" />
              <p className="mt-2 text-sm font-medium text-neutral-300">No session notes saved yet</p>
              <p className="mt-1 text-xs text-neutral-500">
                Write your first study reflection above or save a setup directly from the Position Size Calculator.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <article
                  key={note.id}
                  className="rounded-lg border border-neutral-800 bg-black p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{note.title}</h4>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] text-neutral-500">
                        Updated {new Date(note.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(note)}
                        className="text-xs text-neutral-300 hover:text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label="Delete note"
                        className="text-neutral-500 hover:text-white transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {note.content}
                  </p>
                </article>
              ))}
            </div>
          )}
          </TactileGlassCard>
        </div>
      </div>
    </section>
  );
};
