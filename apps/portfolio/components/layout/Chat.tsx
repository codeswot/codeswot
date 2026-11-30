'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Bell,
  BellOff,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Send,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMessageTime, isCall, isFromOwner, type ChatMessage } from '@/lib/chat';
import { callPhaseLabel } from '@/lib/call';
import { hasStoredVisitorSession, openChat, sendMessage, subscribeToMessages } from '@/lib/db';
import { useVoiceCall } from './useVoiceCall';

const iconButtonClass =
  'hover:bg-brand/10 text-gray-400 hover:text-brand transition-colors duration-200 h-7 w-7 p-0 rounded-md';

const showBrowserNotice = (title: string, body: string, tag: string, onClick: () => void) => {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const notice = new Notification(title, { body, tag });
    notice.onclick = () => {
      window.focus();
      onClick();
      notice.close();
    };
  } catch {
    return;
  }
};

const useRingtone = (active: boolean) => {
  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return;
    let context: AudioContext | null = null;
    try {
      context = new AudioCtx();
    } catch {
      return;
    }

    const chime = () => {
      if (!context || context.state === 'closed') return;
      if (context.state === 'suspended') {
        void context.resume().catch(() => undefined);
      }
      const now = context.currentTime;
      for (const [offset, freq] of [
        [0, 659.25],
        [0.18, 880],
      ] as const) {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.28);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.3);
      }
    };

    chime();
    const timer = setInterval(chime, 2200);
    return () => {
      clearInterval(timer);
      void context?.close().catch(() => undefined);
    };
  }, [active]);
};

const useChatSession = (
  shouldConnect: boolean,
  isOpen: boolean,
  onOwnerMessage: (message: ChatMessage) => void,
) => {
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const isOpenRef = useRef(isOpen);
  const onOwnerMessageRef = useRef(onOwnerMessage);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    onOwnerMessageRef.current = onOwnerMessage;
  }, [onOwnerMessage]);

  useEffect(() => {
    if (!shouldConnect || chatId) return;
    openChat()
      .then(setChatId)
      .catch(() => {
        setUnavailable(true);
        setReady(true);
      });
  }, [shouldConnect, chatId]);

  useEffect(() => {
    if (!chatId) return;
    return subscribeToMessages(
      chatId,
      (next) => {
        if (initialLoadedRef.current) {
          for (const msg of next) {
            if (!knownIdsRef.current.has(msg.id) && isFromOwner(msg) && !isCall(msg)) {
              if (!isOpenRef.current || document.hidden) {
                onOwnerMessageRef.current(msg);
              }
            }
          }
        }
        knownIdsRef.current = new Set(next.map((msg) => msg.id));
        setMessages(next);
      },
      () => {
        setUnavailable(true);
        setReady(true);
      },
      () => {
        initialLoadedRef.current = true;
        setReady(true);
      },
    );
  }, [chatId]);

  return {
    chatId,
    messages,
    loading: !ready && messages.length === 0 && !unavailable,
    unavailable,
  };
};

const useScrollToLatest = (trigger: unknown) => {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [trigger]);
  return endRef;
};

const CallDivider = ({ message }: { message: ChatMessage }) => (
  <div className="flex items-center w-full my-4 text-brand/70 text-sm">
    <div className="flex-1 h-px bg-brand/30" />
    <div className="flex items-center gap-2 px-4">
      <Phone size={16} aria-hidden="true" />
      <span className="font-medium">
        {isFromOwner(message) ? 'Call from codeswot' : 'Call from you'}
      </span>
      <time className="text-xs">{formatMessageTime(message.created)}</time>
    </div>
    <div className="flex-1 h-px bg-brand/30" />
  </div>
);

const MessageBubble = ({
  message,
  replyTarget,
}: {
  message: ChatMessage;
  replyTarget?: ChatMessage;
}) => {
  const fromOwner = isFromOwner(message);
  return (
    <div className={`flex ${fromOwner ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-xs p-3 rounded-lg text-sm ${
          fromOwner ? 'bg-brand/10 text-white rounded-bl-sm' : 'bg-brand text-navy rounded-br-sm'
        }`}
      >
        <span className="sr-only">{fromOwner ? 'Codeswot said' : 'You said'}</span>
        {replyTarget && (
          <div
            className={`mb-2 rounded border-l-2 px-2 py-1 text-xs ${
              fromOwner
                ? 'border-brand bg-navy/50 text-gray-300'
                : 'border-navy/60 bg-navy/15 text-navy/90'
            }`}
          >
            <p className="font-semibold">{isFromOwner(replyTarget) ? 'Mubarak Ibrahim' : 'You'}</p>
            <p className="truncate">{replyTarget.content}</p>
          </div>
        )}
        <p className="leading-relaxed">{message.content}</p>
        <time className="text-xs opacity-70 mt-1 block">{formatMessageTime(message.created)}</time>
      </div>
    </div>
  );
};

const CallButton = ({
  inCall,
  disabled,
  onStart,
  onEnd,
}: {
  inCall: boolean;
  disabled: boolean;
  onStart: () => void;
  onEnd: () => void;
}) => (
  <Button
    variant="ghost"
    size="sm"
    onClick={inCall ? onEnd : onStart}
    disabled={disabled}
    className={iconButtonClass}
    aria-label={inCall ? 'End call' : 'Start audio call'}
  >
    {inCall ? <PhoneOff size={14} /> : <Phone size={14} />}
  </Button>
);

const ChatHeader = ({
  avatar,
  expanded,
  alertsEnabled,
  onToggleAlerts,
  onToggleExpanded,
  onClose,
  callButton,
}: {
  avatar: string;
  expanded: boolean;
  alertsEnabled: boolean;
  onToggleAlerts?: () => void;
  onToggleExpanded: () => void;
  onClose: () => void;
  callButton: ReactNode;
}) => (
  <div className="flex items-center justify-between px-4 py-3 border-b border-brand/20">
    <div className="flex items-center space-x-3">
      <img src={avatar} alt="" className="w-8 h-8 rounded-full border border-brand object-cover" />
      <div>
        <h2 id="chat-title" className="text-white font-semibold text-sm">
          Mubarak Ibrahim
        </h2>
        <p className="text-brand text-xs">The codeswot</p>
      </div>
    </div>
    <div className="flex items-center space-x-1">
      {callButton}
      {onToggleAlerts && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleAlerts}
          className={`${iconButtonClass} ${alertsEnabled ? 'text-brand' : ''}`}
          aria-label={
            alertsEnabled ? 'Browser notifications enabled' : 'Enable browser notifications'
          }
          title={alertsEnabled ? 'Notifications enabled' : 'Enable call & message alerts'}
        >
          {alertsEnabled ? <Bell size={14} /> : <BellOff size={14} />}
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleExpanded}
        className={`hidden md:inline-flex ${iconButtonClass}`}
        aria-label={expanded ? 'Minimize chat window' : 'Expand chat window'}
      >
        {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClose}
        className={iconButtonClass}
        aria-label="Close chat"
      >
        <X size={14} />
      </Button>
    </div>
  </div>
);

const MessageComposer = ({ chatId }: { chatId: string | null }) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !chatId || sending) return;
    setSending(true);
    setFailed(false);
    try {
      await sendMessage(chatId, content);
      setDraft('');
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="px-4 py-3 border-t border-brand/20">
      {failed && (
        <p className="text-red-400 text-xs mb-2" role="alert">
          Message not sent. Please try again.
        </p>
      )}
      <div className="flex items-center space-x-2">
        <label htmlFor="chat-input" className="sr-only">
          Type your message
        </label>
        <input
          id="chat-input"
          type="text"
          placeholder="Type a message..."
          value={draft}
          maxLength={2000}
          onChange={(event) => setDraft(event.target.value)}
          disabled={sending || !chatId}
          className="flex-1 bg-brand/10 border border-brand/20 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-brand h-8 text-sm"
        />
        <Button
          type="submit"
          size="sm"
          disabled={!draft.trim() || sending || !chatId}
          className="bg-brand text-navy hover:bg-brand/90 rounded-lg px-3 py-2 h-8 min-w-[32px]"
          aria-label="Send message"
        >
          <Send size={14} />
        </Button>
      </div>
    </form>
  );
};

const CallBar = ({ call }: { call: ReturnType<typeof useVoiceCall> }) => {
  if (call.incoming) {
    return (
      <div
        className="flex items-center gap-2 border-b border-brand/20 bg-brand/10 px-4 py-2 text-sm"
        role="alert"
      >
        <Phone size={14} aria-hidden="true" />
        <span className="flex-1">Mubarak is calling you</span>
        <Button size="sm" variant="ghost" onClick={call.decline} className="h-7 text-gray-300">
          Decline
        </Button>
        <Button
          size="sm"
          onClick={call.accept}
          className="h-7 bg-brand text-navy hover:bg-brand/90"
        >
          Answer
        </Button>
      </div>
    );
  }
  if (!call.inCall && call.phase !== 'failed') return null;
  return (
    <div
      className="flex items-center gap-2 border-b border-brand/20 bg-brand/10 px-4 py-2 text-sm"
      role="status"
    >
      <Phone size={14} aria-hidden="true" />
      <span className="flex-1">{callPhaseLabel(call.phase)}</span>
      {call.inCall && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={call.toggleMute}
            className={iconButtonClass}
            aria-label={call.muted ? 'Unmute microphone' : 'Mute microphone'}
            aria-pressed={call.muted}
          >
            {call.muted ? <MicOff size={14} /> : <Mic size={14} />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={call.hangUp}
            className="h-6 w-6 p-0 text-red-400 hover:bg-red-500/10"
            aria-label="End call"
          >
            <PhoneOff size={14} />
          </Button>
        </>
      )}
    </div>
  );
};

const FloatingCallPrompt = ({
  call,
  avatar,
  onOpenChat,
}: {
  call: ReturnType<typeof useVoiceCall>;
  avatar: string;
  onOpenChat: () => void;
}) => {
  if (call.incoming) {
    return (
      <div
        role="alert"
        className="fixed bottom-20 right-4 z-50 w-72 rounded-xl border border-brand bg-navy p-4 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-brand bg-brand/10 text-brand">
            <img src={avatar} alt="" className="h-11 w-11 rounded-full object-cover opacity-90" />
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-navy">
              <PhoneIncoming size={11} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">Mubarak Ibrahim</p>
            <p className="text-xs text-brand">Incoming voice call…</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={call.decline}
            className="h-8 flex-1 border border-red-400/30 text-red-300 hover:bg-red-500/10"
          >
            Decline
          </Button>
          <Button
            size="sm"
            onClick={() => {
              call.accept();
              onOpenChat();
            }}
            className="h-8 flex-1 bg-brand text-navy hover:bg-brand/90"
          >
            Answer
          </Button>
        </div>
      </div>
    );
  }
  if (!call.inCall) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-full border border-brand/50 bg-navy px-3 py-2 shadow-xl"
    >
      <Phone size={14} className="text-brand" aria-hidden="true" />
      <button
        type="button"
        onClick={onOpenChat}
        className="text-xs font-medium text-white hover:text-brand"
      >
        {callPhaseLabel(call.phase)}
      </button>
      <Button
        variant="ghost"
        size="sm"
        onClick={call.toggleMute}
        className={iconButtonClass}
        aria-label={call.muted ? 'Unmute microphone' : 'Mute microphone'}
      >
        {call.muted ? <MicOff size={14} /> : <Mic size={14} />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={call.hangUp}
        className="h-6 w-6 p-0 text-red-400 hover:bg-red-500/10"
        aria-label="End call"
      >
        <PhoneOff size={14} />
      </Button>
    </div>
  );
};

const ChatWindow = ({
  avatar,
  expanded,
  alertsEnabled,
  onToggleAlerts,
  onToggleExpanded,
  onClose,
  chatId,
  messages,
  loading,
  unavailable,
  call,
}: {
  avatar: string;
  expanded: boolean;
  alertsEnabled: boolean;
  onToggleAlerts?: () => void;
  onToggleExpanded: () => void;
  onClose: () => void;
  chatId: string | null;
  messages: ChatMessage[];
  loading: boolean;
  unavailable: boolean;
  call: ReturnType<typeof useVoiceCall>;
}) => {
  const endRef = useScrollToLatest(messages.length);
  const byId = new Map(messages.map((message) => [message.id, message]));

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-brand bg-navy shadow-2xl">
      <ChatHeader
        avatar={avatar}
        expanded={expanded}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={onToggleAlerts}
        onToggleExpanded={onToggleExpanded}
        onClose={onClose}
        callButton={
          <CallButton
            inCall={call.inCall}
            disabled={!chatId}
            onStart={call.start}
            onEnd={call.hangUp}
          />
        }
      />
      <CallBar call={call} />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log">
        {loading && (
          <div className="space-y-3 animate-pulse" aria-busy="true">
            <div className="h-10 w-3/4 rounded-lg bg-brand/10" />
            <div className="ml-auto h-8 w-1/2 rounded-lg bg-brand/20" />
          </div>
        )}
        {unavailable && (
          <p className="text-gray-400 text-sm text-center">Chat is unavailable right now.</p>
        )}
        {messages.map((message) =>
          isCall(message) ? (
            <CallDivider key={message.id} message={message} />
          ) : (
            <MessageBubble
              key={message.id}
              message={message}
              replyTarget={message.replyTo ? byId.get(message.replyTo) : undefined}
            />
          ),
        )}
        <div ref={endRef} />
      </div>
      <MessageComposer chatId={chatId} />
    </div>
  );
};

const useModalDialog = (open: boolean) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return dialogRef;
};

export const Chat = ({ avatar }: { avatar: string }) => {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [unread, setUnread] = useState(0);
  const [shouldConnect, setShouldConnect] = useState(() => hasStoredVisitorSession());
  const [alertsEnabled, setAlertsEnabled] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );
  const dialogRef = useModalDialog(open);
  const announcedCallRef = useRef('');

  const openChatDialog = () => {
    setShouldConnect(true);
    setOpen(true);
    setUnread(0);
  };

  const close = () => {
    setOpen(false);
    setExpanded(false);
  };

  const { chatId, messages, loading, unavailable } = useChatSession(
    shouldConnect || open,
    open,
    (message) => {
      if (!open) setUnread((count) => count + 1);
      showBrowserNotice('Mubarak Ibrahim', message.content, `chat-${message.id}`, openChatDialog);
    },
  );
  const call = useVoiceCall(chatId);
  useRingtone(Boolean(call.incoming));

  useEffect(() => {
    const incoming = call.incoming;
    if (!incoming || announcedCallRef.current === incoming.id) return;
    announcedCallRef.current = incoming.id;
    if (!open || document.hidden) {
      showBrowserNotice(
        'Incoming voice call',
        'Mubarak Ibrahim is calling you',
        `call-${incoming.id}`,
        openChatDialog,
      );
    }
  }, [call.incoming, open]);

  const supportsAlerts = typeof Notification !== 'undefined';
  const toggleAlerts = async () => {
    if (!supportsAlerts) return;
    const permission = await Notification.requestPermission();
    setAlertsEnabled(permission === 'granted');
  };

  return (
    <>
      <audio ref={call.speakerRef} autoPlay className="hidden" />
      <dialog
        ref={dialogRef}
        aria-labelledby="chat-title"
        className={expanded ? 'chat-dialog chat-dialog-expanded' : 'chat-dialog'}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {open && (
          <ChatWindow
            avatar={avatar}
            expanded={expanded}
            alertsEnabled={alertsEnabled}
            onToggleAlerts={supportsAlerts ? () => void toggleAlerts() : undefined}
            onToggleExpanded={() => setExpanded((previous) => !previous)}
            onClose={close}
            chatId={chatId}
            messages={messages}
            loading={loading}
            unavailable={unavailable}
            call={call}
          />
        )}
        {open && !expanded && (
          // Sits exactly where the chat FAB is, so tapping the FAB reads as it turning into an X.
          // Desktop/tablet only: on phones the chat window covers the FAB and has its own close button.
          <button
            type="button"
            onClick={close}
            aria-label="Close chat"
            className="chat-fab-close absolute -bottom-16 right-2 hidden h-14 w-14 items-center justify-center rounded-full bg-brand text-navy shadow-lg ring-offset-2 ring-offset-navy-deep transition-shadow duration-200 hover:ring-2 hover:ring-brand/60 hover:shadow-[0_0_12px_rgba(100,255,218,0.15)] md:flex"
          >
            <X size={22} aria-hidden="true" />
          </button>
        )}
      </dialog>
      {!open && <FloatingCallPrompt call={call} avatar={avatar} onOpenChat={openChatDialog} />}
      <Button
        onClick={openChatDialog}
        className={`fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-brand hover:bg-brand text-navy shadow-lg ring-offset-2 ring-offset-navy-deep hover:ring-2 hover:ring-brand/60 hover:shadow-[0_0_12px_rgba(100,255,218,0.15)] transition-[box-shadow,opacity] duration-200 ${
          open ? 'opacity-0 pointer-events-none' : ''
        }`}
        aria-label="Open chat"
        aria-haspopup="dialog"
      >
        {(unread > 0 || call.incoming) && (
          <span
            className="absolute -top-1 -right-1 flex min-w-5 h-5 px-1 items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full animate-pulse border-2 border-white"
            aria-hidden="true"
          >
            {call.incoming ? '!' : unread}
          </span>
        )}
        <MessageCircle
          size={22}
          className={`transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-90 scale-50' : ''}`}
        />
      </Button>
    </>
  );
};
