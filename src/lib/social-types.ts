export type ConnectionStatusValue = "PENDING" | "ACCEPTED" | "DECLINED";
export type ConnectionDirection = "INCOMING" | "OUTGOING";

export interface SocialPerson {
  id: string;
  name: string;
  image: string | null;
  initials: string;
  headline: string;
  department: string;
}

export interface ConnectionState {
  id: string;
  status: ConnectionStatusValue;
  direction: ConnectionDirection;
  conversationId: string | null;
}

export interface ConnectionItem extends ConnectionState {
  person: SocialPerson;
  updatedAt: string;
}

export interface ConnectionHub {
  accepted: ConnectionItem[];
  incoming: ConnectionItem[];
  outgoing: ConnectionItem[];
}

export interface ConversationSummary {
  id: string;
  person: SocialPerson;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface DirectMessageItem {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  read: boolean;
  deleted: boolean;
}

export interface MessageHub {
  conversations: ConversationSummary[];
  activeConversation: ConversationSummary | null;
  messages: DirectMessageItem[];
  viewerId: string;
}

export interface DemoConnectionRecord {
  id: string;
  requesterId: string;
  recipientId: string;
  status: ConnectionStatusValue;
  conversationId: string | null;
  updatedAt: string;
}

export interface DemoMessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  deletedAt: string | null;
  createdAt: string;
}
