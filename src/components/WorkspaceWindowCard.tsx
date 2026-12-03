import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  CornerUpLeft,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Paperclip,
  Plus,
  Send,
  Smile,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  HubUser,
  IdeaBias,
  ScheduledMeeting,
  SharedFileAttachment,
  SharedTradeIdea,
  TradingRoom,
  WorkspaceWindow,
} from '../types/hub';
import type { LedgerEntry } from '../types/academy';
import { makeDmThreadId } from '../hooks/useHiverlandHub';

interface WorkspaceWindowCardProps {
  win: WorkspaceWindow;
  isMaximized: boolean;
  currentUser: HubUser | null;
  peerUser?: HubUser;
  room?: TradingRoom;
  meeting?: ScheduledMeeting;
  messages: ChatMessage[];
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onUploadFile: (file: File) => Promise<SharedFileAttachment>;
  onSendMessage: (payload: {
    threadType: 'dm' | 'room' | 'meeting';
    threadId: string;
    peerUserId?: string;
    text: string;
    fileIds?: string[];
    replyTo?: { id: string; senderHandle: string; excerpt: string };
    idea?: SharedTradeIdea;
  }) => void;
  onToggleReaction: (
    threadType: 'dm' | 'room' | 'meeting',
    threadId: string,
    messageId: string,
    emoji: string
  ) => void;
  onInviteUserId: (
    toUserId: string,
    targetKind: 'room' | 'meeting' | 'dm',
    targetId: string,
    message: string
  ) => void;
  onSetMeetingStatus: (meetingId: string, status: 'scheduled' | 'live' | 'ended') => void;
  onLogIdeaToMatrix: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void;
}

const QUICK_EMOJIS = ['👍', '🔥', '💡', '✅', '❤️'];

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderFileIcon(att: SharedFileAttachment) {
  const lower = att.name.toLowerCase();
  if (att.isImage) return <ImageIcon className="h-4 w-4 shrink-0" />;
  if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return <FileSpreadsheet className="h-4 w-4 shrink-0" />;
  }
  if (lower.endsWith('.zip')) {
    return <Archive className="h-4 w-4 shrink-0" />;
  }
  return <FileText className="h-4 w-4 shrink-0" />;
}

export const WorkspaceWindowCard: React.FC<WorkspaceWindowCardProps> = ({
  win,
  isMaximized,
  currentUser,
  peerUser,
  room,
  meeting,
  messages,
  onMinimize,
  onToggleMaximize,
  onClose,
  onUploadFile,
  onSendMessage,
  onToggleReaction,
  onInviteUserId,
  onSetMeetingStatus,
  onLogIdeaToMatrix,
}) => {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{
    id: string;
    senderHandle: string;
    excerpt: string;
  } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showIdeaForm, setShowIdeaForm] = useState(false);
  const [showInviteBox, setShowInviteBox] = useState(false);
  const [showFilesDrawer, setShowFilesDrawer] = useState(false);
  const [inviteIdInput, setInviteIdInput] = useState('');
  const [savedIdeaMsgId, setSavedIdeaMsgId] = useState<string | null>(null);

  // Online File Attachment State
  const [stagedFiles, setStagedFiles] = useState<SharedFileAttachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [previewImage, setPreviewImage] = useState<SharedFileAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Share Idea Composer State
  const [instrument, setInstrument] = useState('EUR/USD');
  const [bias, setBias] = useState<IdeaBias>('Long');
  const [timeframe, setTimeframe] = useState('15M');
  const [entryPrice, setEntryPrice] = useState('1.0845');
  const [stopLoss, setStopLoss] = useState('1.0825');
  const [targetPrice, setTargetPrice] = useState('1.0895');
  const [rationale, setRationale] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const threadType: 'dm' | 'room' | 'meeting' =
    win.kind === 'room' ? 'room' : win.kind === 'meeting' ? 'meeting' : 'dm';
  const threadId =
    threadType === 'dm' && currentUser
      ? makeDmThreadId(currentUser.userId, win.targetId)
      : win.targetId;

  const threadAttachments = useMemo(() => {
    const items: Array<{ file: SharedFileAttachment; senderHandle: string; createdAt: string }> = [];
    for (const m of messages) {
      if (m.attachments && m.attachments.length > 0) {
        for (const f of m.attachments) {
          items.push({ file: f, senderHandle: m.senderHandle, createdAt: m.createdAt });
        }
      }
    }
    return items.reverse();
  }, [messages]);

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const picked = Array.from(fileList);
    if (picked.length === 0) return;

    const remainingSlots = Math.max(0, 3 - stagedFiles.length);
    if (remainingSlots === 0) {
      setUploadError('You can attach up to 3 files per message.');
      return;
    }

    const batch = picked.slice(0, remainingSlots);
    setUploadError(null);
    setUploadingFiles(true);

    try {
      const uploaded: SharedFileAttachment[] = [];
      for (const file of batch) {
        const result = await onUploadFile(file);
        uploaded.push(result);
      }
      setStagedFiles((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingFiles(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && stagedFiles.length === 0) return;
    onSendMessage({
      threadType,
      threadId,
      peerUserId: threadType === 'dm' ? win.targetId : undefined,
      text: text.trim(),
      fileIds: stagedFiles.length > 0 ? stagedFiles.map((f) => f.id) : undefined,
      replyTo: replyTo || undefined,
    });
    setText('');
    setStagedFiles([]);
    setReplyTo(null);
    setShowEmojiPicker(false);
    setUploadError(null);
  };

  const handleSendIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instrument.trim() || !entryPrice.trim()) return;
    onSendMessage({
      threadType,
      threadId,
      peerUserId: threadType === 'dm' ? win.targetId : undefined,
      text: rationale.trim() || `${instrument.toUpperCase()} ${bias} setup shared`,
      replyTo: replyTo || undefined,
      idea: {
        instrument: instrument.trim().toUpperCase(),
        bias,
        timeframe: timeframe.trim() || '15M',
        entryPrice: entryPrice.trim(),
        stopLoss: stopLoss.trim() || 'N/A',
        targetPrice: targetPrice.trim() || 'N/A',
        rationale: rationale.trim(),
      },
    });
    setRationale('');
    setReplyTo(null);
    setShowIdeaForm(false);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteIdInput.trim()) return;
    onInviteUserId(
      inviteIdInput.trim().toUpperCase(),
      win.kind === 'room' ? 'room' : win.kind === 'meeting' ? 'meeting' : 'dm',
      win.targetId,
      `Join ${win.title} on Hiverland`
    );
    setInviteIdInput('');
    setShowInviteBox(false);
  };

  const isMeetingHost = Boolean(meeting && currentUser && meeting.hostId === currentUser.userId);

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          void handleFilesSelected(e.dataTransfer.files);
        }
      }}
      className={`liquid-glass relative rounded-2xl flex flex-col overflow-hidden transition-colors ${
        isMaximized ? 'h-[700px]' : 'h-[610px]'
      } ${isDraggingOver ? 'border-white/70 ring-1 ring-white/40' : ''}`}
    >
      {/* Hidden File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.csv,.txt,.md,.json,.xlsx,.xls,.docx,.doc,.zip"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            void handleFilesSelected(e.target.files);
          }
        }}
      />

      {/* Drag & Drop File Overlay */}
      {isDraggingOver && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/85 backdrop-blur-sm">
          <div className="rounded-2xl border border-dashed border-white/60 bg-black/90 px-6 py-5 text-center space-y-1.5">
            <Paperclip className="mx-auto h-6 w-6 text-white" />
            <p className="font-display text-sm font-bold text-white">
              Drop files to attach & share online
            </p>
            <p className="text-[11px] text-neutral-400">
              PNG, JPG, PDF, CSV, XLSX, TXT, JSON, or ZIP (max 5 MB)
            </p>
          </div>
        </div>
      )}

      {/* Window Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-black/60 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400">
            <span>
              {win.kind === 'room'
                ? `Room · ${room?.code || win.targetId}`
                : win.kind === 'meeting'
                  ? `Session · ${meeting?.code || win.targetId} · ${meeting?.status || 'live'}`
                  : `Direct Text · ${win.targetId}`}
            </span>
            {threadAttachments.length > 0 && (
              <span>· {threadAttachments.length} shared {threadAttachments.length === 1 ? 'file' : 'files'}</span>
            )}
          </div>
          <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
            {win.kind === 'dm' ? peerUser?.handle || win.title : win.title}
          </h3>
        </div>

        {/* Window & File Drawer Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowFilesDrawer((v) => !v)}
            title="View Shared Files in Thread"
            aria-label="Toggle shared files drawer"
            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 ${
              showFilesDrawer ? 'liquid-btn-primary' : 'liquid-btn'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Files ({threadAttachments.length})</span>
          </button>

          {(win.kind === 'room' || win.kind === 'meeting') && (
            <button
              type="button"
              onClick={() => setShowInviteBox((v) => !v)}
              title="Invite Trader by ID"
              aria-label="Invite by User ID"
              className="liquid-btn rounded-xl p-2 text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
            </button>
          )}

          {isMeetingHost && meeting && (
            <button
              type="button"
              onClick={() =>
                onSetMeetingStatus(meeting.id, meeting.status === 'live' ? 'ended' : 'live')
              }
              className="liquid-btn rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
            >
              {meeting.status === 'live' ? 'End Session' : 'Start Live'}
            </button>
          )}

          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize window"
            className="liquid-btn rounded-xl p-2 text-neutral-300"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            aria-label={isMaximized ? 'Restore window size' : 'Maximize window'}
            className="liquid-btn rounded-xl p-2 text-neutral-300"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close window"
            className="liquid-btn rounded-xl p-2 text-neutral-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Invite by User ID Drawer */}
      {showInviteBox && (
        <form
          onSubmit={handleInviteSubmit}
          className="flex items-center gap-2 border-b border-white/10 bg-black/80 px-4 py-2.5"
        >
          <input
            type="text"
            value={inviteIdInput}
            onChange={(e) => setInviteIdInput(e.target.value)}
            placeholder="Enter trader's ID (e.g., HV-XXXX)..."
            className="flex-1 rounded-lg border border-white/20 bg-black px-3 py-1.5 font-mono text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
          />
          <button
            type="submit"
            className="liquid-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Send Invite
          </button>
        </form>
      )}

      {/* Collapsible Shared Files Drawer */}
      {showFilesDrawer && (
        <div className="border-b border-white/15 bg-black/85 px-4 py-3 space-y-2 max-h-48 overflow-y-auto">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">
              Shared Files in {win.title}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="liquid-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
            >
              <Paperclip className="h-3 w-3" />
              <span>Attach File</span>
            </button>
          </div>
          {threadAttachments.length === 0 ? (
            <p className="text-[11px] text-neutral-400">
              No files shared in this thread yet. Drag & drop a chart image, CSV, PDF, or study document anywhere here.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {threadAttachments.map(({ file, senderHandle }) => (
                <a
                  key={`${file.id}-${senderHandle}`}
                  href={`${file.url}?download=1`}
                  download={file.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-xs hover:border-white/40 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {renderFileIcon(file)}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{file.name}</p>
                      <p className="truncate font-mono text-[10px] text-neutral-400">
                        {formatFileSize(file.sizeBytes)} · by {senderHandle}
                      </p>
                    </div>
                  </div>
                  <Download className="h-3.5 w-3.5 text-neutral-300 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Text & File Sharing Chat Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center p-6 space-y-2">
            <p className="text-sm font-medium text-neutral-200">
              No messages yet in {win.title}
            </p>
            <p className="text-xs text-neutral-400 max-w-xs">
              Send a text message, attach charts, PDFs, or CSV spreadsheets online, or share a trade setup card.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = Boolean(currentUser && msg.senderId === currentUser.userId);
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl border px-3.5 py-2.5 space-y-2 ${
                    isMine
                      ? 'border-white/35 bg-white text-black'
                      : 'border-white/15 bg-black/75 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px]">
                    <span
                      className={`font-semibold ${
                        isMine ? 'text-neutral-700' : 'text-neutral-300'
                      }`}
                    >
                      {isMine ? 'You' : msg.senderHandle}{' '}
                      <span className="font-mono opacity-75">· {msg.senderId}</span>
                    </span>
                    <span
                      className={`font-mono ${
                        isMine ? 'text-neutral-600' : 'text-neutral-500'
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Reply Quote */}
                  {msg.replyTo && (
                    <div
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                        isMine
                          ? 'border-black/15 bg-black/5 text-neutral-700'
                          : 'border-white/15 bg-white/5 text-neutral-300'
                      }`}
                    >
                      <p className="font-semibold">{msg.replyTo.senderHandle}</p>
                      <p className="truncate opacity-80">{msg.replyTo.excerpt}</p>
                    </div>
                  )}

                  {/* Online Shared File Attachments */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="space-y-2">
                      {msg.attachments.map((att) =>
                        att.isImage ? (
                          <div
                            key={att.id}
                            className={`overflow-hidden rounded-xl border ${
                              isMine ? 'border-black/20 bg-black/5' : 'border-white/20 bg-black/80'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewImage(att)}
                              className="block w-full text-left"
                              title="Click to enlarge image"
                            >
                              <img
                                src={att.url}
                                alt={att.name}
                                className="max-h-56 w-full object-cover"
                              />
                            </button>
                            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px]">
                              <span className="truncate font-medium">{att.name}</span>
                              <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                                <span className="opacity-70">{formatFileSize(att.sizeBytes)}</span>
                                <a
                                  href={`${att.url}?download=1`}
                                  download={att.name}
                                  className="inline-flex items-center gap-1 underline hover:opacity-80"
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Save</span>
                                </a>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <a
                            key={att.id}
                            href={`${att.url}?download=1`}
                            download={att.name}
                            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs transition-colors ${
                              isMine
                                ? 'border-black/20 bg-black/5 text-black hover:bg-black/10'
                                : 'border-white/20 bg-white/5 text-white hover:border-white/40'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {renderFileIcon(att)}
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{att.name}</p>
                                <p className="font-mono text-[10px] opacity-75">
                                  {formatFileSize(att.sizeBytes)} · Download
                                </p>
                              </div>
                            </div>
                            <Download className="h-4 w-4 shrink-0" />
                          </a>
                        )
                      )}
                    </div>
                  )}

                  {/* Shared Trade Idea Card */}
                  {msg.idea && (
                    <div
                      className={`rounded-xl border p-3 space-y-1.5 text-xs ${
                        isMine
                          ? 'border-black/20 bg-black/5 text-black'
                          : 'border-white/20 bg-white/5 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono font-bold">
                        <span>
                          {msg.idea.instrument} · {msg.idea.bias} ({msg.idea.timeframe})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onLogIdeaToMatrix({
                              date: new Date().toISOString().slice(0, 10),
                              instrument: `${msg.idea!.instrument} (${msg.idea!.bias})`,
                              currency: 'USD',
                              amountMinorUnits: 0,
                              rMultipleBasisPoints: 0,
                              outcome: 'Observation',
                              dynamicValues: { setup_grade: 'A · Shared Setup' },
                              note: `Shared by ${msg.senderHandle} (${msg.senderId}) · Entry ${msg.idea!.entryPrice} | Stop ${msg.idea!.stopLoss} | Target ${msg.idea!.targetPrice}`,
                            });
                            setSavedIdeaMsgId(msg.id);
                            setTimeout(() => setSavedIdeaMsgId(null), 2000);
                          }}
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold inline-flex items-center gap-1 ${
                            isMine ? 'bg-black text-white' : 'bg-white text-black'
                          }`}
                        >
                          <Layers className="h-2.5 w-2.5" />
                          <span>{savedIdeaMsgId === msg.id ? 'Saved' : 'Save to Matrix'}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-3 font-mono text-[11px] opacity-85">
                        <span>Entry: {msg.idea.entryPrice}</span>
                        <span>Stop: {msg.idea.stopLoss}</span>
                        <span>Target: {msg.idea.targetPrice}</span>
                      </div>
                    </div>
                  )}

                  {/* Text Message */}
                  {msg.text && (
                    <p className="text-xs sm:text-sm leading-relaxed break-words">{msg.text}</p>
                  )}

                  {/* Quick Actions + Emoji Reactions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1">
                      {Object.entries(msg.reactions || {}).map(([emoji, userIds]) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onToggleReaction(threadType, threadId, msg.id, emoji)}
                          className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-mono ${
                            isMine
                              ? 'border-black/20 bg-black/10 text-black'
                              : 'border-white/20 bg-white/10 text-white'
                          }`}
                        >
                          {emoji} {userIds.length}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 opacity-75 hover:opacity-100 transition-opacity">
                      {QUICK_EMOJIS.slice(0, 3).map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => onToggleReaction(threadType, threadId, msg.id, em)}
                          className="text-[11px] px-1 hover:scale-110 transition-transform"
                          aria-label={`React with ${em}`}
                        >
                          {em}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setReplyTo({
                            id: msg.id,
                            senderHandle: msg.senderHandle,
                            excerpt:
                              msg.text ||
                              (msg.attachments?.[0]?.name
                                ? `File: ${msg.attachments[0].name}`
                                : 'Trade Setup'),
                          })
                        }
                        aria-label="Reply to message"
                        className="p-0.5"
                      >
                        <CornerUpLeft className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Share Trade Setup Form Drawer */}
      {showIdeaForm && (
        <form
          onSubmit={handleSendIdea}
          className="border-t border-white/15 bg-black/85 p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Share Trade Setup Card</span>
            <button
              type="button"
              onClick={() => setShowIdeaForm(false)}
              className="text-neutral-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
              placeholder="EUR/USD"
              className="rounded-lg border border-white/20 bg-black px-2.5 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            />
            <select
              aria-label="Direction"
              value={bias}
              onChange={(e) => setBias(e.target.value as IdeaBias)}
              className="rounded-lg border border-white/20 bg-black px-2 py-1.5 text-xs text-white focus:border-white focus:outline-none"
            >
              <option value="Long">Long</option>
              <option value="Short">Short</option>
              <option value="Watch">Watch</option>
            </select>
            <input
              type="text"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              placeholder="15M"
              className="rounded-lg border border-white/20 bg-black px-2.5 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              placeholder="Entry"
              className="rounded-lg border border-white/20 bg-black px-2.5 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            />
            <input
              type="text"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder="Stop"
              className="rounded-lg border border-white/20 bg-black px-2.5 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            />
            <input
              type="text"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Target"
              className="rounded-lg border border-white/20 bg-black px-2.5 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              placeholder="Short explanation..."
              className="flex-1 rounded-lg border border-white/20 bg-black px-3 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="liquid-btn-primary rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Share Card
            </button>
          </div>
        </form>
      )}

      {/* Reply Bar */}
      {replyTo && (
        <div className="flex items-center justify-between gap-2 border-t border-white/15 bg-black/80 px-4 py-2 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-white">Replying to {replyTo.senderHandle}: </span>
            <span className="text-neutral-400 truncate">{replyTo.excerpt}</span>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="text-neutral-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Emoji Bar */}
      {showEmojiPicker && (
        <div className="flex items-center gap-2 border-t border-white/10 bg-black/80 px-4 py-2">
          {['👍', '🔥', '💡', '✅', '❤️', '👏', '🎯', '📈', '📉'].map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setText((prev) => `${prev}${em}`)}
              className="text-base hover:scale-110 transition-transform"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Staged File Attachments Preview */}
      {(stagedFiles.length > 0 || uploadingFiles || uploadError) && (
        <div className="border-t border-white/15 bg-black/85 px-4 py-2.5 space-y-2">
          {uploadError && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-300">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="text-neutral-400 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {uploadingFiles && (
            <div className="flex items-center gap-2 text-xs text-neutral-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Uploading file for online sharing...</span>
            </div>
          )}

          {stagedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {stagedFiles.map((f) => (
                <div
                  key={f.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs text-white max-w-[230px]"
                >
                  {renderFileIcon(f)}
                  <span className="truncate">{f.name}</span>
                  <span className="font-mono text-[10px] text-neutral-400 shrink-0">
                    {formatFileSize(f.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStagedFiles((prev) => prev.filter((item) => item.id !== f.id))
                    }
                    aria-label={`Remove ${f.name}`}
                    className="text-neutral-300 hover:text-white shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Text & File Sharing Composer */}
      <form
        onSubmit={handleSendText}
        className="border-t border-white/15 bg-black/70 p-3 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setShowIdeaForm((v) => !v)}
          title="Share Trade Setup"
          aria-label="Share Trade Setup"
          className={`rounded-xl p-2 shrink-0 ${showIdeaForm ? 'liquid-btn-primary' : 'liquid-btn'}`}
        >
          <Plus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingFiles || stagedFiles.length >= 3}
          title="Attach Chart, PDF, CSV, or File (max 5 MB)"
          aria-label="Attach File"
          className="liquid-btn rounded-xl p-2 shrink-0 disabled:opacity-40"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiPicker((v) => !v)}
          title="Emoji"
          aria-label="Toggle Emoji Picker"
          className="liquid-btn rounded-xl p-2 shrink-0"
        >
          <Smile className="h-4 w-4" />
        </button>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message traders or attach a file..."
          maxLength={1000}
          className="flex-1 min-w-0 rounded-xl border border-white/20 bg-black/80 px-3.5 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
        />

        <button
          type="submit"
          disabled={uploadingFiles || (!text.trim() && stagedFiles.length === 0)}
          aria-label="Send message"
          className="liquid-btn-primary rounded-xl p-2.5 shrink-0 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Enlarged Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="liquid-glass max-w-3xl w-full rounded-2xl overflow-hidden border border-white/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 text-xs">
              <span className="truncate font-medium text-white">{previewImage.name}</span>
              <div className="flex items-center gap-2">
                <a
                  href={`${previewImage.url}?download=1`}
                  download={previewImage.name}
                  className="liquid-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Download className="h-3 w-3" />
                  <span>Download</span>
                </a>
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-btn rounded-lg px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Open</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="liquid-btn rounded-lg p-1.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center bg-black p-4 max-h-[75vh] overflow-auto">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[68vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
