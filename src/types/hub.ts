export type WindowKind = 'dm' | 'room' | 'meeting';

export interface WorkspaceWindow {
  id: string;
  kind: WindowKind;
  targetId: string; // peer userId for dm, roomId for room, meetingId for meeting
  title: string;
  minimized?: boolean;
}

export interface HubUser {
  userId: string;
  handle: string;
  joinedAt: string;
}

export type IdeaBias = 'Long' | 'Short' | 'Watch';

export interface SharedTradeIdea {
  instrument: string;
  bias: IdeaBias;
  entryPrice: string;
  stopLoss: string;
  targetPrice: string;
  timeframe: string;
  rationale: string;
}

export interface SharedFileAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  isImage: boolean;
}

export interface ChatMessage {
  id: string;
  threadType: 'dm' | 'room' | 'meeting';
  threadId: string; // roomId, meetingId, or sorted dm key "dm:HV-AAAA:HV-BBBB"
  senderId: string;
  senderHandle: string;
  text: string;
  attachments?: SharedFileAttachment[];
  replyTo?: {
    id: string;
    senderHandle: string;
    excerpt: string;
  };
  idea?: SharedTradeIdea;
  reactions: Record<string, string[]>; // emoji -> array of userIds
  createdAt: string;
}

export type RoomVisibility = 'public' | 'invite';

export interface TradingRoom {
  id: string;
  code: string;
  name: string;
  topic: string;
  hostId: string;
  hostHandle: string;
  visibility: RoomVisibility;
  allowedUserIds: string[];
  createdAt: string;
  messages: ChatMessage[];
}

export interface ScheduledMeeting {
  id: string;
  code: string;
  title: string;
  agenda: string;
  hostId: string;
  hostHandle: string;
  scheduledFor: string;
  durationMin: number;
  attendeeIds: string[];
  status: 'scheduled' | 'live' | 'ended';
  createdAt: string;
  messages: ChatMessage[];
}

export interface RoomInvite {
  id: string;
  fromUserId: string;
  fromHandle: string;
  toUserId: string;
  targetKind: 'room' | 'meeting' | 'dm';
  targetId: string;
  targetCode: string;
  targetName: string;
  message: string;
  createdAt: string;
}

export interface HubSnapshot {
  usersDirectory: HubUser[];
  rooms: TradingRoom[];
  meetings: ScheduledMeeting[];
  directMessages: Record<string, ChatMessage[]>; // dmThreadId -> messages
  invites: RoomInvite[];
  onlineUserIds: string[];
}
