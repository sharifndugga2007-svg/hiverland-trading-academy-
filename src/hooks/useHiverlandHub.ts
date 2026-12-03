import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  HubSnapshot,
  HubUser,
  RoomInvite,
  RoomVisibility,
  ScheduledMeeting,
  SharedFileAttachment,
  SharedTradeIdea,
  TradingRoom,
} from '../types/hub';

const USER_IDENTITY_STORAGE = 'hiverland_node_identity_v2';

interface StoredIdentity {
  userId: string;
  handle: string;
}

export function makeDmThreadId(userA: string, userB: string): string {
  const [a, b] = [userA.toUpperCase(), userB.toUpperCase()].sort();
  return `dm:${a}:${b}`;
}

function readStoredIdentity(): StoredIdentity | null {
  try {
    const raw = window.localStorage.getItem(USER_IDENTITY_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredIdentity>;
    if (typeof parsed.userId === 'string' && parsed.userId) {
      return {
        userId: parsed.userId,
        handle: typeof parsed.handle === 'string' ? parsed.handle : 'Member',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredIdentity(user: HubUser) {
  try {
    window.localStorage.setItem(
      USER_IDENTITY_STORAGE,
      JSON.stringify({ userId: user.userId, handle: user.handle })
    );
  } catch {
    // Ignore storage quota error
  }
}

export function useHiverlandHub() {
  const [user, setUser] = useState<HubUser | null>(null);
  const [snapshot, setSnapshot] = useState<HubSnapshot>({
    usersDirectory: [],
    rooms: [],
    meetings: [],
    directMessages: {},
    invites: [],
    onlineUserIds: [],
  });
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [initialInviteTarget, setInitialInviteTarget] = useState<{
    kind: 'dm' | 'room';
    id: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const userRef = useRef<HubUser | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorBanner(msg);
    setTimeout(() => {
      setErrorBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const sendWs = useCallback((payload: unknown) => {
    const sock = wsRef.current;
    if (sock && sock.readyState === WebSocket.OPEN) {
      sock.send(JSON.stringify(payload));
    }
  }, []);

  // Register user on mount & keep WebSocket connected
  useEffect(() => {
    let cancelled = false;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    async function bootstrap() {
      const stored = readStoredIdentity();
      try {
        const res = await fetch('/api/users/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stored || {}),
        });
        if (!res.ok) throw new Error('Registration request failed');
        const data = (await res.json()) as { user: HubUser; snapshot: HubSnapshot };
        if (cancelled) return;
        setUser(data.user);
        setSnapshot(data.snapshot);
        saveStoredIdentity(data.user);

        // Parse invite URL (?invite=HV-XXXX or ?room=RM-XXXX)
        const params = new URLSearchParams(window.location.search);
        const inviteUserId = params.get('invite');
        const roomCode = params.get('room');
        if (inviteUserId && inviteUserId.toUpperCase() !== data.user.userId) {
          setInitialInviteTarget({ kind: 'dm', id: inviteUserId.toUpperCase() });
        } else if (roomCode) {
          const match = data.snapshot.rooms.find(
            (r) => r.code.toLowerCase() === roomCode.toLowerCase()
          );
          if (match) setInitialInviteTarget({ kind: 'room', id: match.id });
        }

        connectSocket(data.user.userId);
      } catch {
        if (!cancelled) {
          reconnectTimer = window.setTimeout(bootstrap, 2000);
        }
      }
    }

    function connectSocket(userId: string) {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'auth:identify', userId }));
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          const parsed = JSON.parse(event.data as string);
          if (!parsed || typeof parsed !== 'object') return;
          msg = parsed as Record<string, unknown>;
        } catch {
          return;
        }

        const type = msg.type;

        if (type === 'init:state') {
          setUser(msg.user as HubUser);
          setSnapshot(msg.snapshot as HubSnapshot);
          return;
        }

        if (type === 'users:directory') {
          setSnapshot((prev) => ({
            ...prev,
            usersDirectory: msg.usersDirectory as HubUser[],
          }));
          return;
        }

        if (type === 'presence:online') {
          setSnapshot((prev) => ({
            ...prev,
            onlineUserIds: msg.onlineUserIds as string[],
          }));
          return;
        }

        if (type === 'room:created') {
          const newRoom = msg.room as TradingRoom;
          setSnapshot((prev) => {
            if (prev.rooms.some((r) => r.id === newRoom.id)) return prev;
            return { ...prev, rooms: [...prev.rooms, newRoom] };
          });
          return;
        }

        if (type === 'meeting:created') {
          const mtg = msg.meeting as ScheduledMeeting;
          setSnapshot((prev) => {
            if (prev.meetings.some((m) => m.id === mtg.id)) return prev;
            return { ...prev, meetings: [mtg, ...prev.meetings] };
          });
          return;
        }

        if (type === 'meeting:updated') {
          const mtg = msg.meeting as ScheduledMeeting;
          setSnapshot((prev) => ({
            ...prev,
            meetings: prev.meetings.map((m) => (m.id === mtg.id ? mtg : m)),
          }));
          return;
        }

        if (type === 'chat:message') {
          const chatMsg = msg.message as ChatMessage;
          setSnapshot((prev) => {
            if (chatMsg.threadType === 'room') {
              return {
                ...prev,
                rooms: prev.rooms.map((r) => {
                  if (r.id !== chatMsg.threadId) return r;
                  if (r.messages.some((m) => m.id === chatMsg.id)) return r;
                  return { ...r, messages: [...r.messages, chatMsg] };
                }),
              };
            }
            if (chatMsg.threadType === 'meeting') {
              return {
                ...prev,
                meetings: prev.meetings.map((m) => {
                  if (m.id !== chatMsg.threadId) return m;
                  if (m.messages.some((x) => x.id === chatMsg.id)) return m;
                  return { ...m, messages: [...m.messages, chatMsg] };
                }),
              };
            }
            const existing = prev.directMessages[chatMsg.threadId] || [];
            if (existing.some((x) => x.id === chatMsg.id)) return prev;
            return {
              ...prev,
              directMessages: {
                ...prev.directMessages,
                [chatMsg.threadId]: [...existing, chatMsg],
              },
            };
          });
          return;
        }

        if (type === 'chat:message_updated') {
          const updated = msg.message as ChatMessage;
          setSnapshot((prev) => {
            if (updated.threadType === 'room') {
              return {
                ...prev,
                rooms: prev.rooms.map((r) =>
                  r.id === updated.threadId
                    ? {
                        ...r,
                        messages: r.messages.map((m) => (m.id === updated.id ? updated : m)),
                      }
                    : r
                ),
              };
            }
            if (updated.threadType === 'meeting') {
              return {
                ...prev,
                meetings: prev.meetings.map((mt) =>
                  mt.id === updated.threadId
                    ? {
                        ...mt,
                        messages: mt.messages.map((m) => (m.id === updated.id ? updated : m)),
                      }
                    : mt
                ),
              };
            }
            const existing = prev.directMessages[updated.threadId] || [];
            return {
              ...prev,
              directMessages: {
                ...prev.directMessages,
                [updated.threadId]: existing.map((m) => (m.id === updated.id ? updated : m)),
              },
            };
          });
          return;
        }

        if (type === 'invite:received') {
          const invite = msg.invite as RoomInvite;
          const unlockedRoom = msg.unlockedRoom as TradingRoom | undefined;
          const updatedMeeting = msg.updatedMeeting as ScheduledMeeting | undefined;
          setSnapshot((prev) => {
            const nextInvites = prev.invites.some((i) => i.id === invite.id)
              ? prev.invites
              : [invite, ...prev.invites];
            const nextRooms = unlockedRoom
              ? prev.rooms.map((r) => (r.id === unlockedRoom.id ? unlockedRoom : r))
              : prev.rooms;
            const nextMeetings = updatedMeeting
              ? prev.meetings.map((m) => (m.id === updatedMeeting.id ? updatedMeeting : m))
              : prev.meetings;
            return {
              ...prev,
              invites: nextInvites,
              rooms: nextRooms,
              meetings: nextMeetings,
            };
          });
          if (userRef.current && invite.toUserId === userRef.current.userId) {
            showToast(`Invite from ${invite.fromHandle} (${invite.fromUserId}) to ${invite.targetName}`);
          }
          return;
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          const delay = Math.min(8000, 1000 * Math.pow(1.5, attempt++));
          reconnectTimer = window.setTimeout(() => connectSocket(userId), delay);
        }
      };
    }

    bootstrap();

    return () => {
      cancelled = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [sendWs, showToast]);

  const updateHandle = useCallback(
    async (newHandle: string) => {
      const trimmed = newHandle.trim();
      if (!user || !trimmed) return;
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.userId, handle: trimmed }),
      });
      if (!res.ok) {
        showError('Could not update display name right now.');
        return;
      }
      const data = (await res.json()) as { user: HubUser; snapshot: HubSnapshot };
      setUser(data.user);
      setSnapshot(data.snapshot);
      saveStoredIdentity(data.user);
      sendWs({ type: 'auth:identify', userId: data.user.userId });
      showToast(`Display name updated to ${data.user.handle}`);
    },
    [sendWs, showError, showToast, user]
  );

  const uploadSharedFile = useCallback(
    async (file: File): Promise<SharedFileAttachment> => {
      const current = userRef.current;
      if (!current) {
        throw new Error('Connecting your trader ID — please wait a moment.');
      }
      if (file.size === 0) {
        throw new Error('Selected file is empty.');
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('File exceeds the 5 MB size limit.');
      }
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-User-Id': current.userId,
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      });
      const payload = (await res.json()) as { file?: SharedFileAttachment; error?: string };
      if (!res.ok || !payload.file) {
        throw new Error(payload.error || 'Could not upload file.');
      }
      return payload.file;
    },
    []
  );

  const sendMessage = useCallback(
    (payload: {
      threadType: 'dm' | 'room' | 'meeting';
      threadId: string;
      peerUserId?: string;
      text: string;
      fileIds?: string[];
      replyTo?: { id: string; senderHandle: string; excerpt: string };
      idea?: SharedTradeIdea;
    }) => {
      sendWs({ type: 'chat:send', ...payload });
    },
    [sendWs]
  );

  const toggleReaction = useCallback(
    (threadType: 'dm' | 'room' | 'meeting', threadId: string, messageId: string, emoji: string) => {
      sendWs({ type: 'chat:react', threadType, threadId, messageId, emoji });
    },
    [sendWs]
  );

  const createRoom = useCallback(
    (payload: { name: string; topic: string; visibility: RoomVisibility }) => {
      sendWs({ type: 'room:create', ...payload });
      showToast(`Room "${payload.name}" created`);
    },
    [sendWs, showToast]
  );

  const scheduleMeeting = useCallback(
    (payload: { title: string; agenda: string; scheduledFor: string; durationMin: number }) => {
      sendWs({ type: 'meeting:schedule', ...payload });
      showToast(`Session "${payload.title}" started`);
    },
    [sendWs, showToast]
  );

  const setMeetingStatus = useCallback(
    (meetingId: string, status: 'scheduled' | 'live' | 'ended') => {
      sendWs({ type: 'meeting:status', meetingId, status });
    },
    [sendWs]
  );

  const joinMeeting = useCallback(
    (meetingId: string) => {
      sendWs({ type: 'meeting:join', meetingId });
    },
    [sendWs]
  );

  const sendInvite = useCallback(
    (toUserId: string, targetKind: 'room' | 'meeting' | 'dm', targetId: string, message: string) => {
      sendWs({ type: 'invite:send', toUserId, targetKind, targetId, message });
      showToast(`Invite sent to ${toUserId.toUpperCase()}`);
    },
    [sendWs, showToast]
  );

  return {
    user,
    snapshot,
    wsConnected,
    statusMessage,
    errorBanner,
    initialInviteTarget,
    updateHandle,
    uploadSharedFile,
    sendMessage,
    toggleReaction,
    createRoom,
    scheduleMeeting,
    setMeetingStatus,
    joinMeeting,
    sendInvite,
  };
}
