'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneOff,
  Send,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMessageTime, isCall, isFromOwner, type ChatMessage } from '@/lib/chat';
import { callPhaseLabel } from '@/lib/call';
import { openChat, sendMessage, subscribeToMessages } from '@/lib/db';
import { useVoiceCall } from './useVoiceCall';

const iconButtonClass =
  'hover:bg-brand/10 text-gray-400 hover:text-brand transition-colors duration-200 h-7 w-7 p-0 rounded-md';

const useChatSession = () => {
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const markUnavailable = () => setUnavailable(true);

  useEffect(() => {
    openChat().then(setChatId).catch(markUnavailable);
  }, []);

  useEffect(() => {
    if (!chatId) return;
    return subscribeToMessages(chatId, setMessages, markUnavailable);
  }, [chatId]);

  return { chatId, messages, unavailable };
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

const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const fromOwner = isFromOwner(message);
  return (
    <div className={`flex ${fromOwner ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-xs p-3 rounded-lg text-sm ${
          fromOwner ? 'bg-brand/10 text-white rounded-bl-sm' : 'bg-brand text-navy rounded-br-sm'
        }`}
      >
        <span className="sr-only">{fromOwner ? 'Codeswot said' : 'You said'}</span>
        <p className="leading-relaxed">{message.content}</p>
        <time className="text-xs opacity-70 mt-1">{formatMessageTime(message.created)}</time>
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
  onToggleExpanded,
  onClose,
  callButton,
}: {
  avatar: string;
  expanded: boolean;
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

const ChatWindow = ({
  avatar,
  expanded,
  onToggleExpanded,
  onClose,
}: {
  avatar: string;
  expanded: boolean;
  onToggleExpanded: () => void;
  onClose: () => void;
}) => {
  const { chatId, messages, unavailable } = useChatSession();
  const call = useVoiceCall(chatId);
  const endRef = useScrollToLatest(messages.length);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-brand bg-navy shadow-2xl">
      <ChatHeader
        avatar={avatar}
        expanded={expanded}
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
      <audio ref={call.speakerRef} autoPlay className="hidden" />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log">
        {unavailable && (
          <p className="text-gray-400 text-sm text-center">Chat is unavailable right now.</p>
        )}
        {messages.map((message) =>
          isCall(message) ? (
            <CallDivider key={message.id} message={message} />
          ) : (
            <MessageBubble key={message.id} message={message} />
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
  const dialogRef = useModalDialog(open);
  const close = () => {
    setOpen(false);
    setExpanded(false);
  };

  return (
    <>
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
            onToggleExpanded={() => setExpanded((previous) => !previous)}
            onClose={close}
          />
        )}
      </dialog>
      <Button
        onClick={() => setOpen(true)}
        className={`fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-brand text-navy hover:bg-brand/90 shadow-lg hover:shadow-[0_0_24px_rgba(100,255,218,0.4)] hover:-translate-y-0.5 active:scale-95 transition-[transform,background-color,box-shadow,opacity] duration-200 ${
          open ? 'opacity-0 pointer-events-none' : ''
        }`}
        aria-label="Open chat"
        aria-haspopup="dialog"
      >
        <span
          className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-pulse border-2 border-white"
          aria-hidden="true"
        />
        <MessageCircle size={22} />
      </Button>
    </>
  );
};
