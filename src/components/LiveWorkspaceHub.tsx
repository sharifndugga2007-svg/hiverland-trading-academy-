import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  HubSnapshot,
  HubUser,
  RoomVisibility,
  SharedFileAttachment,
  SharedTradeIdea,
  WindowKind,
  WorkspaceWindow,
} from '../types/hub';
import type { LedgerEntry } from '../types/academy';
import { makeDmThreadId } from '../hooks/useHiverlandHub';
import { copyTextSafely } from '../utils/clipboard';
import { WorkspaceWindowCard } from './WorkspaceWindowCard';

interface LiveWorkspaceHubProps {
  user: HubUser | null;
  snapshot: HubSnapshot;
  wsConnected: boolean;
  initialInviteTarget: { kind: 'dm' | 'room'; id: string } | null;
  onUpdateHandle: (newHandle: string) => Promise<void>;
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
  onCreateRoom: (payload: { name: string; topic: string; visibility: RoomVisibility }) => void;
  onScheduleMeeting: (payload: {
    title: string;
    agenda: string;
    scheduledFor: string;
    durationMin: number;
  }) => void;
  onSetMeetingStatus: (meetingId: string, status: 'scheduled' | 'live' | 'ended') => void;
  onJoinMeeting: (meetingId: string) => void;
  onSendInvite: (
    toUserId: string,
    targetKind: 'room' | 'meeting' | 'dm',
    targetId: string,
    message: string
  ) => void;
  onLogIdeaToMatrix: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void;
}

type DirectoryFilter = 'all' | 'people' | 'rooms' | 'files';

interface IndexedSharedFile {
  file: SharedFileAttachment;
  senderHandle: string;
  senderId: string;
  createdAt: string;
  threadKind: WindowKind;
  targetId: string;
  threadTitle: string;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const LiveWorkspaceHub: React.FC<LiveWorkspaceHubProps> = ({
  user,
  snapshot,
  wsConnected,
  initialInviteTarget,
  onUpdateHandle,
  onUploadFile,
  onSendMessage,
  onToggleReaction,
  onCreateRoom,
  onScheduleMeeting,
  onSetMeetingStatus,
  onJoinMeeting,
  onSendInvite,
  onLogIdeaToMatrix,
}) => {
  const [openWindows, setOpenWindows] = useState<WorkspaceWindow[]>([
    {
      id: 'win-room-room-alpha',
      kind: 'room',
      targetId: 'room-alpha',
      title: 'Global Lounge',
    },
  ]);
  const [layoutMode, setLayoutMode] = useState<'multi' | 'single'>('multi');
  const [maximizedWindowId, setMaximizedWindowId] = useState<string | null>(null);

  // Identity & Quick ID Controls
  const [handleInput, setHandleInput] = useState('');
  const [copiedState, setCopiedState] = useState<'id' | 'link' | null>(null);
  const [connectIdInput, setConnectIdInput] = useState('');

  // Sidebar Directory Filters & Creation Forms
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomTopic, setRoomTopic] = useState('');
  const [roomVisibility, setRoomVisibility] = useState<RoomVisibility>('public');

  const [showCreateMeeting, setShowCreateMeeting] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingAgenda, setMeetingAgenda] = useState('');
  const [meetingDuration, setMeetingDuration] = useState(45);

  useEffect(() => {
    if (user?.handle) {
      setHandleInput(user.handle);
    }
  }, [user?.handle]);

  // Helper to open or restore/focus a window cleanly
  const openOrFocusWindow = (kind: WindowKind, targetId: string, title: string) => {
    const winId = `win-${kind}-${targetId}`;
    setOpenWindows((prev) => {
      const exists = prev.find((w) => w.id === winId);
      if (exists) {
        return prev.map((w) =>
          w.id === winId ? { ...w, minimized: false, title } : w
        );
      }
      return [...prev, { id: winId, kind, targetId, title, minimized: false }];
    });
    if (layoutMode === 'single') {
      setMaximizedWindowId(winId);
    }
    if (kind === 'meeting') {
      onJoinMeeting(targetId);
    }
  };

  // Auto-open invite target from URL (?invite=HV-XXXX or ?room=RM-XXXX)
  useEffect(() => {
    if (!initialInviteTarget) return;
    if (initialInviteTarget.kind === 'dm') {
      const match = snapshot.usersDirectory.find(
        (u) => u.userId.toUpperCase() === initialInviteTarget.id.toUpperCase()
      );
      openOrFocusWindow('dm', initialInviteTarget.id, match?.handle || initialInviteTarget.id);
    } else if (initialInviteTarget.kind === 'room') {
      const room = snapshot.rooms.find((r) => r.id === initialInviteTarget.id);
      if (room) openOrFocusWindow('room', room.id, room.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialInviteTarget]);

  const closeWindow = (winId: string) => {
    setOpenWindows((prev) => prev.filter((w) => w.id !== winId));
    if (maximizedWindowId === winId) setMaximizedWindowId(null);
  };

  const minimizeWindow = (winId: string) => {
    setOpenWindows((prev) =>
      prev.map((w) => (w.id === winId ? { ...w, minimized: true } : w))
    );
    if (maximizedWindowId === winId) setMaximizedWindowId(null);
  };

  const restoreWindow = (winId: string) => {
    setOpenWindows((prev) =>
      prev.map((w) => (w.id === winId ? { ...w, minimized: false } : w))
    );
    if (layoutMode === 'single') {
      setMaximizedWindowId(winId);
    }
  };

  const copyMyId = async () => {
    if (!user) return;
    await copyTextSafely(user.userId);
    setCopiedState('id');
    setTimeout(() => setCopiedState(null), 2000);
  };

  const copyInviteLink = async () => {
    if (!user) return;
    const url = `${window.location.origin}/?invite=${encodeURIComponent(user.userId)}`;
    await copyTextSafely(url);
    setCopiedState('link');
    setTimeout(() => setCopiedState(null), 2000);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleInput.trim()) return;
    await onUpdateHandle(handleInput.trim());
  };

  const handleMessageById = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = connectIdInput.trim().toUpperCase();
    if (!targetId || (user && targetId === user.userId)) return;
    const peer = snapshot.usersDirectory.find((u) => u.userId.toUpperCase() === targetId);
    const label = peer?.handle || targetId;
    openOrFocusWindow('dm', targetId, label);
    setConnectIdInput('');
  };

  const handleCreateRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    onCreateRoom({
      name: roomName.trim(),
      topic: roomTopic.trim(),
      visibility: roomVisibility,
    });
    setRoomName('');
    setRoomTopic('');
    setShowCreateRoom(false);
  };

  const handleCreateMeetingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingTitle.trim()) return;
    onScheduleMeeting({
      title: meetingTitle.trim(),
      agenda: meetingAgenda.trim(),
      scheduledFor: new Date().toISOString(),
      durationMin: meetingDuration,
    });
    setMeetingTitle('');
    setMeetingAgenda('');
    setShowCreateMeeting(false);
  };

  const q = searchQuery.trim().toLowerCase();

  const otherUsers = useMemo(
    () =>
      snapshot.usersDirectory.filter((u) => {
        if (user && u.userId === user.userId) return false;
        if (!q) return true;
        return u.handle.toLowerCase().includes(q) || u.userId.toLowerCase().includes(q);
      }),
    [q, snapshot.usersDirectory, user]
  );

  const filteredRooms = useMemo(
    () =>
      snapshot.rooms.filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.topic.toLowerCase().includes(q)
        );
      }),
    [q, snapshot.rooms]
  );

  const filteredMeetings = useMemo(
    () =>
      snapshot.meetings.filter((m) => {
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.code.toLowerCase().includes(q) ||
          m.agenda.toLowerCase().includes(q)
        );
      }),
    [q, snapshot.meetings]
  );

  const sharedFilesIndex = useMemo(() => {
    const items: IndexedSharedFile[] = [];

    for (const r of snapshot.rooms) {
      for (const m of r.messages) {
        if (m.attachments) {
          for (const f of m.attachments) {
            items.push({
              file: f,
              senderHandle: m.senderHandle,
              senderId: m.senderId,
              createdAt: m.createdAt,
              threadKind: 'room',
              targetId: r.id,
              threadTitle: r.name,
            });
          }
        }
      }
    }

    for (const mtg of snapshot.meetings) {
      for (const m of mtg.messages) {
        if (m.attachments) {
          for (const f of m.attachments) {
            items.push({
              file: f,
              senderHandle: m.senderHandle,
              senderId: m.senderId,
              createdAt: m.createdAt,
              threadKind: 'meeting',
              targetId: mtg.id,
              threadTitle: mtg.title,
            });
          }
        }
      }
    }

    if (user) {
      for (const [threadId, msgs] of Object.entries(snapshot.directMessages)) {
        const parts = threadId.split(':');
        const peerId = parts[1] === user.userId ? parts[2] : parts[1];
        const peer = snapshot.usersDirectory.find((u) => u.userId === peerId);
        const title = peer?.handle || peerId || 'Direct Chat';
        for (const m of msgs) {
          if (m.attachments) {
            for (const f of m.attachments) {
              items.push({
                file: f,
                senderHandle: m.senderHandle,
                senderId: m.senderId,
                createdAt: m.createdAt,
                threadKind: 'dm',
                targetId: peerId,
                threadTitle: title,
              });
            }
          }
        }
      }
    }

    items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    if (!q) return items;
    return items.filter(
      (item) =>
        item.file.name.toLowerCase().includes(q) ||
        item.senderHandle.toLowerCase().includes(q) ||
        item.threadTitle.toLowerCase().includes(q)
    );
  }, [q, snapshot.directMessages, snapshot.meetings, snapshot.rooms, snapshot.usersDirectory, user]);

  const incomingInvitesForMe = useMemo(
    () => snapshot.invites.filter((inv) => user && inv.toUserId === user.userId).slice(0, 4),
    [snapshot.invites, user]
  );

  const visibleWindows = openWindows.filter((w) => !w.minimized);

  return (
    <section className="space-y-6">
      {/* Top Bar: Personal Invite ID + Quick Text Chat by Trader ID */}
      <div className="liquid-glass rounded-2xl p-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-center">
        <div className="lg:col-span-6 space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-[11px] font-mono text-neutral-400">
                Your Personal Invite ID {wsConnected ? '· Live' : '· Connecting...'}
              </p>
              <p className="font-mono text-2xl font-bold tracking-wider text-white">
                {user?.userId || 'HV-....'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyMyId}
                className="liquid-btn rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedState === 'id' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedState === 'id' ? 'ID Copied' : 'Copy My ID'}</span>
              </button>
              <button
                type="button"
                onClick={copyInviteLink}
                className="liquid-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedState === 'link' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                <span>{copiedState === 'link' ? 'Link Copied' : 'Copy Invite Link'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="flex items-center gap-2 max-w-md">
            <input
              type="text"
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              placeholder="Your display name"
              maxLength={28}
              className="flex-1 rounded-xl border border-white/20 bg-black/80 px-3 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="liquid-btn rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Update Name
            </button>
          </form>
        </div>

        {/* Message & Share Files Directly by Trader ID */}
        <div className="lg:col-span-6 space-y-2 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-5">
          <p className="text-xs font-medium text-neutral-300">
            Text Any Trader & Share Files by ID
          </p>
          <form onSubmit={handleMessageById} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={connectIdInput}
              onChange={(e) => setConnectIdInput(e.target.value)}
              placeholder="Enter trader's ID (e.g., HV-SHARIF)"
              className="flex-1 min-w-[180px] rounded-xl border border-white/20 bg-black/80 px-3 py-2 font-mono text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="liquid-btn-primary rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Open Text Chat</span>
            </button>
          </form>
        </div>
      </div>

      {/* Main Split: Directory Sidebar + Multi-Window Text & File Exchange Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Directory Sidebar */}
        <aside className="lg:col-span-4 liquid-glass rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-white">
              Traders, Rooms & Files
            </h2>
            <span className="font-mono text-[11px] text-neutral-400">
              {snapshot.onlineUserIds.length} online
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trader, room, or file..."
              className="w-full rounded-xl border border-white/15 bg-black/80 pl-8 pr-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          {/* Directory Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-black/60 p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'people', label: 'Traders' },
                { id: 'rooms', label: 'Rooms' },
                { id: 'files', label: `Files (${sharedFilesIndex.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirectoryFilter(tab.id)}
                className={`rounded-lg py-1.5 text-[11px] font-medium transition-all truncate px-1 ${
                  directoryFilter === tab.id
                    ? 'liquid-btn-primary font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Received Invites Banner */}
          {incomingInvitesForMe.length > 0 && (
            <div className="rounded-xl border border-white/25 bg-black/70 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-white flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5" />
                <span>Invites for You</span>
              </p>
              {incomingInvitesForMe.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/80 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{inv.targetName}</p>
                    <p className="truncate text-[10px] text-neutral-400">
                      From {inv.fromHandle} ({inv.fromUserId})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openOrFocusWindow(
                        inv.targetKind === 'dm' ? 'dm' : inv.targetKind,
                        inv.targetKind === 'dm' ? inv.fromUserId : inv.targetId,
                        inv.targetKind === 'dm' ? inv.fromHandle : inv.targetName
                      )
                    }
                    className="liquid-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold shrink-0"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
            {/* Traders Directory */}
            {(directoryFilter === 'all' || directoryFilter === 'people') && (
              <div className="space-y-2">
                <p className="text-[11px] font-mono text-neutral-400">
                  Traders ({otherUsers.length})
                </p>
                {otherUsers.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-2">No matching traders found.</p>
                ) : (
                  otherUsers.map((person) => {
                    const isOnline = snapshot.onlineUserIds.includes(person.userId);
                    return (
                      <div
                        key={person.userId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/70 p-2.5 hover:border-white/30 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => openOrFocusWindow('dm', person.userId, person.handle)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-semibold text-white">
                            {person.handle}
                          </p>
                          <p className="font-mono text-[10px] text-neutral-400">
                            {person.userId} · {isOnline ? 'Online' : 'Offline'}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => openOrFocusWindow('dm', person.userId, person.handle)}
                          title="Message & Share Files"
                          className="liquid-btn-primary rounded-lg px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <MessageSquare className="h-3 w-3" />
                          <span>Message</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Rooms & Live Study Sessions List */}
            {(directoryFilter === 'all' || directoryFilter === 'rooms') && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-mono text-neutral-400">
                      Rooms ({filteredRooms.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCreateRoom((v) => !v)}
                      className="liquid-btn rounded-lg px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      <span>New Room</span>
                    </button>
                  </div>

                  {showCreateRoom && (
                    <form
                      onSubmit={handleCreateRoomSubmit}
                      className="rounded-xl border border-white/25 bg-black/90 p-3 space-y-2"
                    >
                      <input
                        type="text"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        placeholder="Room name (e.g., Gold & FX Desk)"
                        required
                        className="w-full rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={roomTopic}
                        onChange={(e) => setRoomTopic(e.target.value)}
                        placeholder="Short topic..."
                        className="w-full rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          aria-label="Room visibility"
                          value={roomVisibility}
                          onChange={(e) => setRoomVisibility(e.target.value as RoomVisibility)}
                          className="rounded-lg border border-white/20 bg-black px-2 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                        >
                          <option value="public">Public (Anyone)</option>
                          <option value="invite">Invite-Only (By ID)</option>
                        </select>
                        <button
                          type="submit"
                          className="liquid-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          Create
                        </button>
                      </div>
                    </form>
                  )}

                  {filteredRooms.map((room) => (
                    <div
                      key={room.id}
                      className="rounded-xl border border-white/10 bg-black/70 p-2.5 hover:border-white/30 transition-colors flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => openOrFocusWindow('room', room.id, room.name)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-white">{room.name}</p>
                        <p className="font-mono text-[10px] text-neutral-400">
                          {room.code} · {room.visibility === 'invite' ? 'Invite-only' : 'Public'} ·{' '}
                          {room.messages.length} msgs
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrFocusWindow('room', room.id, room.name)}
                        className="liquid-btn rounded-lg px-2.5 py-1 text-[11px] font-medium shrink-0"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>

                {/* Text Study Sessions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-mono text-neutral-400">
                      Study Sessions ({filteredMeetings.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCreateMeeting((v) => !v)}
                      className="liquid-btn rounded-lg px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      <span>New Session</span>
                    </button>
                  </div>

                  {showCreateMeeting && (
                    <form
                      onSubmit={handleCreateMeetingSubmit}
                      className="rounded-xl border border-white/25 bg-black/90 p-3 space-y-2"
                    >
                      <input
                        type="text"
                        value={meetingTitle}
                        onChange={(e) => setMeetingTitle(e.target.value)}
                        placeholder="Session title (e.g., NY Open Chart Review)"
                        required
                        className="w-full rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={meetingAgenda}
                        onChange={(e) => setMeetingAgenda(e.target.value)}
                        placeholder="Agenda or topic..."
                        className="w-full rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          aria-label="Duration"
                          value={meetingDuration}
                          onChange={(e) => setMeetingDuration(Number(e.target.value))}
                          className="rounded-lg border border-white/20 bg-black px-2 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                        >
                          <option value={30}>30 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                          <option value={90}>90 min</option>
                        </select>
                        <button
                          type="submit"
                          className="liquid-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          Start Session
                        </button>
                      </div>
                    </form>
                  )}

                  {filteredMeetings.map((mtg) => (
                    <div
                      key={mtg.id}
                      className="rounded-xl border border-white/10 bg-black/70 p-2.5 hover:border-white/30 transition-colors flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => openOrFocusWindow('meeting', mtg.id, mtg.title)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-white">{mtg.title}</p>
                        <p className="font-mono text-[10px] text-neutral-400">
                          {mtg.code} · {mtg.status} · {mtg.messages.length} msgs
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrFocusWindow('meeting', mtg.id, mtg.title)}
                        className="liquid-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold shrink-0"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shared Files Repository Browser */}
            {(directoryFilter === 'all' || directoryFilter === 'files') && (
              <div className="space-y-2">
                <p className="text-[11px] font-mono text-neutral-400 flex items-center gap-1.5">
                  <FolderOpen className="h-3 w-3" />
                  <span>Online Shared Files ({sharedFilesIndex.length})</span>
                </p>
                {sharedFilesIndex.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-2">
                    No files uploaded yet. Click the paperclip button inside any chat window to share charts, PDFs, or spreadsheets online.
                  </p>
                ) : (
                  sharedFilesIndex.map((entry, idx) => (
                    <div
                      key={`${entry.file.id}-${idx}`}
                      className="rounded-xl border border-white/10 bg-black/70 p-2.5 space-y-2 hover:border-white/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {entry.file.isImage ? (
                            <ImageIcon className="h-4 w-4 text-white shrink-0" />
                          ) : (
                            <FileText className="h-4 w-4 text-white shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {entry.file.name}
                            </p>
                            <p className="truncate font-mono text-[10px] text-neutral-400">
                              {formatFileSize(entry.file.sizeBytes)} · {entry.senderHandle} in{' '}
                              {entry.threadTitle}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`${entry.file.url}?download=1`}
                          download={entry.file.name}
                          className="liquid-btn-primary rounded-lg px-2.5 py-1 text-[10px] font-semibold inline-flex items-center gap-1"
                        >
                          <Download className="h-3 w-3" />
                          <span>Download</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            openOrFocusWindow(entry.threadKind, entry.targetId, entry.threadTitle)
                          }
                          className="liquid-btn rounded-lg px-2.5 py-1 text-[10px] font-medium"
                        >
                          Open Thread
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Multi-Window Text & File Exchange Stage */}
        <div className="lg:col-span-8 space-y-4">
          {/* Window Dock & Multi-Window Controls */}
          <div className="liquid-glass rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {openWindows.length === 0 ? (
                <span className="text-xs text-neutral-400 px-2">
                  No windows open — select any trader, room, or session on the left.
                </span>
              ) : (
                openWindows.map((win) => (
                  <div
                    key={win.id}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs ${
                      win.minimized
                        ? 'border-white/15 bg-black/60 text-neutral-400'
                        : 'border-white/35 bg-white/10 text-white font-medium'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => restoreWindow(win.id)}
                      className="truncate max-w-[130px] text-left"
                    >
                      {win.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => closeWindow(win.id)}
                      aria-label={`Close ${win.title}`}
                      className="text-neutral-400 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setLayoutMode('multi');
                  setMaximizedWindowId(null);
                }}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                  layoutMode === 'multi' ? 'liquid-btn-primary' : 'liquid-btn'
                }`}
              >
                Multi-Window Grid
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('single')}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                  layoutMode === 'single' ? 'liquid-btn-primary' : 'liquid-btn'
                }`}
              >
                Single Focus
              </button>
            </div>
          </div>

          {/* Open Windows Container */}
          {visibleWindows.length === 0 ? (
            <div className="liquid-glass rounded-2xl p-10 text-center space-y-4">
              <Users className="mx-auto h-8 w-8 text-neutral-400" />
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Message Traders & Share Files Across Multiple Windows
                </h3>
                <p className="mt-1 text-xs text-neutral-400 max-w-md mx-auto">
                  Click any trader, room, or session on the left to exchange live text messages, setups, chart PNGs, PDFs, and CSV files side-by-side.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openOrFocusWindow('room', 'room-alpha', 'Global Lounge')}
                  className="liquid-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Open Global Lounge
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openOrFocusWindow('meeting', 'mtg-801', 'Daily Market & Risk Sync')
                  }
                  className="liquid-btn rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Open Live Session
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-5 ${
                layoutMode === 'multi' && !maximizedWindowId && visibleWindows.length > 1
                  ? 'grid-cols-1 xl:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {visibleWindows.map((win) => {
                const room =
                  win.kind === 'room'
                    ? snapshot.rooms.find((r) => r.id === win.targetId)
                    : undefined;
                const meeting =
                  win.kind === 'meeting'
                    ? snapshot.meetings.find((m) => m.id === win.targetId)
                    : undefined;
                const peerUser =
                  win.kind === 'dm'
                    ? snapshot.usersDirectory.find(
                        (u) => u.userId.toUpperCase() === win.targetId.toUpperCase()
                      )
                    : undefined;

                const dmThreadId =
                  win.kind === 'dm' && user ? makeDmThreadId(user.userId, win.targetId) : '';

                const messages =
                  win.kind === 'room'
                    ? room?.messages || []
                    : win.kind === 'meeting'
                      ? meeting?.messages || []
                      : snapshot.directMessages[dmThreadId] || [];

                const isMaximized =
                  layoutMode === 'single' || maximizedWindowId === win.id;

                if (
                  layoutMode === 'single' &&
                  maximizedWindowId &&
                  maximizedWindowId !== win.id
                ) {
                  return null;
                }
                if (
                  layoutMode === 'single' &&
                  !maximizedWindowId &&
                  visibleWindows[visibleWindows.length - 1]?.id !== win.id
                ) {
                  return null;
                }

                return (
                  <div
                    key={win.id}
                    className={maximizedWindowId === win.id ? 'col-span-full' : ''}
                  >
                    <WorkspaceWindowCard
                      win={win}
                      isMaximized={isMaximized}
                      currentUser={user}
                      peerUser={peerUser}
                      room={room}
                      meeting={meeting}
                      messages={messages}
                      onMinimize={() => minimizeWindow(win.id)}
                      onToggleMaximize={() =>
                        setMaximizedWindowId((cur) => (cur === win.id ? null : win.id))
                      }
                      onClose={() => closeWindow(win.id)}
                      onUploadFile={onUploadFile}
                      onSendMessage={onSendMessage}
                      onToggleReaction={onToggleReaction}
                      onInviteUserId={onSendInvite}
                      onSetMeetingStatus={onSetMeetingStatus}
                      onLogIdeaToMatrix={onLogIdeaToMatrix}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
