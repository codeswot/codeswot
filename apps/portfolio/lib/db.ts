import PocketBase from 'pocketbase';
import {
  applyMessageChange,
  mergeMessages,
  newVisitorCredentials,
  parseVisitorCredentials,
  toChatMessage,
  toMessageAction,
  type ChatMessage,
  type MessageRecord,
  type VisitorCredentials,
} from './chat';
import { toCall, toSfuReply, type CallRecord, type SfuReply, type StoredCall } from './call';
import type { ContactFields } from './contact';
import {
  buildPortfolio,
  type ExperienceRecord,
  type MentorRecord,
  type Portfolio,
  type ProfileRecord,
  type ProjectRecord,
  type QuoteRecord,
} from './portfolio';
import type { FileUrl } from './records';

const backendUrl = (): string => {
  const configured = process.env.NEXT_PUBLIC_POCKETBASE_URL;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_POCKETBASE_URL must be set for production builds');
  }
  return 'http://127.0.0.1:8090';
};

const pocketbase = new PocketBase(backendUrl());
pocketbase.autoCancellation(false);

const MENTOR_LIMIT = 3;
const VISITOR_STORAGE_KEY = 'codeswot.visitor';

const fileUrl: FileUrl = (record, filename) => pocketbase.files.getURL(record, filename);

export const getPortfolio = async (): Promise<Portfolio> => {
  const [profiles, quotes, mentors, experience, projects] = await Promise.all([
    pocketbase.collection('profile').getList<ProfileRecord>(1, 1),
    pocketbase.collection('quotes').getFullList<QuoteRecord>({ filter: 'featured = true' }),
    pocketbase
      .collection('mentors')
      .getList<MentorRecord>(1, MENTOR_LIMIT, { sort: 'order,created' }),
    pocketbase.collection('experience').getFullList<ExperienceRecord>({ sort: '-start' }),
    pocketbase
      .collection('projects')
      .getFullList<ProjectRecord>({ sort: 'order,created', expand: 'technologies' }),
  ]);
  return buildPortfolio(
    { profile: profiles.items[0], quotes, mentors: mentors.items, experience, projects },
    fileUrl,
  );
};

export const submitContactForm = (form: ContactFields) =>
  pocketbase.collection('contacts').create(form);

const visitors = () => pocketbase.collection('visitors');

const signInWith = (credentials: VisitorCredentials) =>
  visitors().authWithPassword(credentials.email, credentials.password);

const registerVisitor = async () => {
  const credentials = newVisitorCredentials(() => crypto.randomUUID());
  await visitors().create({ ...credentials, passwordConfirm: credentials.password });
  localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(credentials));
  return credentials;
};

const hasVisitorSession = () =>
  pocketbase.authStore.isValid && pocketbase.authStore.record?.collectionName === 'visitors';

export const hasStoredVisitorSession = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    hasVisitorSession() ||
    parseVisitorCredentials(localStorage.getItem(VISITOR_STORAGE_KEY)) !== null
  );
};

const refreshVisitorSession = async () => {
  try {
    await visitors().authRefresh();
    return true;
  } catch {
    pocketbase.authStore.clear();
    return false;
  }
};

const signInVisitor = async () => {
  if (hasVisitorSession() && (await refreshVisitorSession())) return;
  const stored = parseVisitorCredentials(localStorage.getItem(VISITOR_STORAGE_KEY));
  if (stored) {
    try {
      await signInWith(stored);
      return;
    } catch {
      localStorage.removeItem(VISITOR_STORAGE_KEY);
    }
  }
  await signInWith(await registerVisitor());
};

const findOrCreateChat = async (): Promise<string> => {
  await signInVisitor();
  const chats = pocketbase.collection('chats');
  const existing = await chats.getList(1, 1);
  const found = existing.items[0];
  if (found) return found.id;
  const created = await chats.create({ visitor: pocketbase.authStore.record?.id });
  return created.id;
};

let openingChat: Promise<string> | undefined;

export const openChat = (): Promise<string> => {
  openingChat ??= findOrCreateChat().catch((error: unknown) => {
    openingChat = undefined;
    throw error;
  });
  return openingChat;
};

export const sendMessage = (chatId: string, content: string) =>
  pocketbase
    .collection('messages')
    .create({ chat: chatId, sender: 'visitor', kind: 'text', content });

export const subscribeToMessages = (
  chatId: string,
  onChange: (messages: ChatMessage[]) => void,
  onError: () => void,
  onLoaded?: () => void,
) => {
  const messages = pocketbase.collection('messages');
  const filter = pocketbase.filter('chat = {:chat}', { chat: chatId });
  let current: ChatMessage[] = [];

  const subscription = messages.subscribe<MessageRecord>(
    '*',
    ({ action, record }) => {
      const change = toMessageAction(action);
      if (!change) return;
      current = applyMessageChange(current, change, toChatMessage(record));
      onChange(current);
    },
    { filter },
  );

  void messages
    .getFullList<MessageRecord>({ filter, sort: 'created,@rowid' })
    .then((loaded) => {
      current = mergeMessages(loaded.map(toChatMessage), current);
      onChange(current);
      onLoaded?.();
    })
    .catch(onError);

  return () => {
    void subscription.then(
      (unsubscribe) => unsubscribe(),
      () => undefined,
    );
  };
};

const CALLS_PATH = '/api/codeswot/calls';

export const startCall = async (chatId: string): Promise<string> => {
  const { id } = await pocketbase.send<{ id: string }>(CALLS_PATH, {
    method: 'POST',
    body: { chat: chatId },
  });
  return id;
};

export const findCall = async (callId: string) =>
  toCall(await pocketbase.collection('calls').getOne<StoredCall>(callId));

export const findRingingCallForVisitor = async (chatId: string): Promise<CallRecord | null> => {
  const result = await pocketbase.collection('calls').getList<StoredCall>(1, 1, {
    sort: '-created',
    filter: pocketbase.filter('chat = {:chat} && status = "ringing" && caller = "owner"', {
      chat: chatId,
    }),
  });
  const record = result.items[0];
  return record ? toCall(record) : null;
};

export const callIceServers = async (callId: string): Promise<RTCIceServer[]> => {
  const { iceServers } = await pocketbase.send<{ iceServers: RTCIceServer[] }>(
    `${CALLS_PATH}/${callId}/ice`,
    {},
  );
  return iceServers;
};

export const createCallSession = (callId: string) =>
  pocketbase.send(`${CALLS_PATH}/${callId}/session`, { method: 'POST' });

export const sendCallTracks = async (callId: string, body: object): Promise<SfuReply> =>
  toSfuReply(
    await pocketbase.send<unknown>(`${CALLS_PATH}/${callId}/tracks`, { method: 'POST', body }),
  );

export const renegotiateCall = (callId: string, body: object) =>
  pocketbase.send(`${CALLS_PATH}/${callId}/renegotiate`, { method: 'PUT', body });

export const endCall = (callId: string) =>
  pocketbase.send(`${CALLS_PATH}/${callId}/end`, { method: 'POST' });

export const watchCalls = (chatId: string, onChange: (call: CallRecord) => void) => {
  const subscription = pocketbase
    .collection('calls')
    .subscribe<StoredCall>('*', ({ record }) => onChange(toCall(record)), {
      filter: pocketbase.filter('chat = {:chat}', { chat: chatId }),
    });
  return () => {
    void subscription.then(
      (unsubscribe) => unsubscribe(),
      () => undefined,
    );
  };
};
