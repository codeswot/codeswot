'use client';

import { useEffect, useRef, useState } from 'react';
import { isRingingForVisitor, type CallPhase, type CallRecord } from '@/lib/call';
import { endCall, findRingingCallForVisitor, startCall, watchCalls } from '@/lib/db';
import { VoiceCall, type VoiceCallEvent } from '@/lib/voice-call';

const PHASE_FOR_EVENT: Record<VoiceCallEvent, CallPhase> = {
  waiting: 'waiting',
  connected: 'connected',
  ended: 'idle',
  failed: 'failed',
};

export const useVoiceCall = (chatId: string | null) => {
  const speakerRef = useRef<HTMLAudioElement>(null);
  const callRef = useRef<VoiceCall | null>(null);
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [muted, setMuted] = useState(false);
  const [incoming, setIncoming] = useState<CallRecord | null>(null);

  const release = () => {
    callRef.current?.close();
    callRef.current = null;
    setMuted(false);
  };

  useEffect(() => {
    if (!chatId) return;
    void findRingingCallForVisitor(chatId)
      .then((ringing) => {
        if (!ringing || callRef.current) return;
        setIncoming((previous) => previous ?? ringing);
      })
      .catch(() => undefined);
    return watchCalls(chatId, (call) => {
      const active = callRef.current;
      if (active?.callId === call.id) {
        active.follow(call);
        return;
      }
      if (active) return;
      setIncoming((previous) => {
        if (isRingingForVisitor(call)) return call;
        return previous?.id === call.id ? null : previous;
      });
    });
  }, [chatId]);

  useEffect(
    () => () => {
      const active = callRef.current;
      if (!active) return;
      active.close();
      void endCall(active.callId).catch(() => undefined);
    },
    [],
  );

  const join = (callId: string) => {
    const speaker = speakerRef.current;
    if (!speaker) return;
    const call = new VoiceCall(callId, speaker, (event) => {
      setPhase(PHASE_FOR_EVENT[event]);
      if (event === 'ended' || event === 'failed') release();
    });
    callRef.current = call;
    setIncoming(null);
    setPhase('connecting');
    call.join();
  };

  const start = async () => {
    if (!chatId || callRef.current) return;
    setPhase('connecting');
    try {
      join(await startCall(chatId));
    } catch {
      setPhase('failed');
    }
  };

  const accept = () => {
    if (incoming) join(incoming.id);
  };

  const decline = () => {
    if (!incoming) return;
    void endCall(incoming.id).catch(() => undefined);
    setIncoming(null);
  };

  const hangUp = () => {
    const active = callRef.current;
    release();
    setPhase('idle');
    if (active) void endCall(active.callId).catch(() => undefined);
  };

  const toggleMute = () => {
    const next = !muted;
    callRef.current?.setMuted(next);
    setMuted(next);
  };

  return {
    speakerRef,
    phase,
    muted,
    incoming,
    inCall: phase === 'connecting' || phase === 'waiting' || phase === 'connected',
    start: () => void start(),
    accept,
    decline,
    hangUp,
    toggleMute,
  };
};
