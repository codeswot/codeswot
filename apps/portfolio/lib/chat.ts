import { fromStoredDate, type StoredRecord } from './records';

export type Sender = 'owner' | 'visitor';
export type MessageKind = 'text' | 'call';
export type MessageAction = 'create' | 'update' | 'delete';

export interface ChatMessage {
  id: string;
  content: string;
  sender: Sender;
  kind: MessageKind;
  replyTo?: string;
  created: string;
}

export interface MessageRecord extends StoredRecord {
  chat: string;
  content: string;
  sender: Sender;
  kind: MessageKind;
  replyTo?: string;
  created: string;
}

export interface VisitorCredentials {
  email: string;
  password: string;
}

export const toChatMessage = ({
  id,
  content,
  sender,
  kind,
  replyTo,
  created,
}: MessageRecord): ChatMessage => ({
  id,
  content,
  sender,
  kind,
  ...(replyTo ? { replyTo } : {}),
  created: fromStoredDate(created),
});

export const applyMessageChange = (
  messages: ChatMessage[],
  action: MessageAction,
  message: ChatMessage,
): ChatMessage[] => {
  if (action === 'create')
    return [...messages.filter((existing) => existing.id !== message.id), message];
  if (action === 'update')
    return messages.map((existing) => (existing.id === message.id ? message : existing));
  return messages.filter((existing) => existing.id !== message.id);
};

export const mergeMessages = (loaded: ChatMessage[], received: ChatMessage[]): ChatMessage[] => {
  const byId = new Map([...loaded, ...received].map((message) => [message.id, message]));
  return [...byId.values()].sort((first, second) => first.created.localeCompare(second.created));
};

export const isFromOwner = (message: ChatMessage) => message.sender === 'owner';

export const isCall = (message: ChatMessage) => message.kind === 'call';

export const newVisitorCredentials = (randomId: () => string): VisitorCredentials => ({
  email: `${randomId()}@visitors.codeswot.invalid`,
  password: randomId(),
});

export const parseVisitorCredentials = (stored: string | null): VisitorCredentials | null => {
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { email, password } = parsed as Record<string, unknown>;
    return typeof email === 'string' && typeof password === 'string' ? { email, password } : null;
  } catch {
    return null;
  }
};

const MESSAGE_ACTIONS: readonly MessageAction[] = ['create', 'update', 'delete'];

export const toMessageAction = (action: string): MessageAction | undefined =>
  MESSAGE_ACTIONS.find((known) => known === action);

export const formatMessageTime = (timestamp: string, locale?: string) =>
  new Date(timestamp).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
