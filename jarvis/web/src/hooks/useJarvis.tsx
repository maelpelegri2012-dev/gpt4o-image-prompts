import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, streamChat, AuthError } from "../lib/api";
import { usePrefs, type Prefs } from "../lib/prefs";
import { useRecognition, useRecorder, useSynthesis } from "./useSpeech";
import { useAudioLevels } from "./useAudioLevels";
import type {
  ChatMessage, ConversationSummary, Conversation, JarvisState, Notification, PendingAction, SystemStatus, Task,
} from "../lib/types";

export interface Toast { id: number; level: "info" | "succès" | "alerte"; text: string }
export interface ConfirmRequest { id: string; label: string; danger?: boolean; run: () => Promise<void> | void }

interface Ctx {
  prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void;
  state: JarvisState;
  messages: ChatMessage[]; conversationId: string | null; conversations: ConversationSummary[];
  notifications: Notification[]; tasks: Task[]; system: SystemStatus | null; online: boolean; needsToken: boolean;
  send: (text: string, opts?: { speak?: boolean }) => Promise<void>;
  stopAll: () => void;
  newConversation: () => void;
  openConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  listen: () => void; listening: boolean; interim: string; levels: number[];
  speak: (t: string) => void; voices: SpeechSynthesisVoice[];
  toast: (text: string, level?: Toast["level"]) => void; toasts: Toast[]; dismissToast: (id: number) => void;
  confirm: (c: Omit<ConfirmRequest, "id">) => void; confirmations: ConfirmRequest[]; resolveConfirm: (id: string, ok: boolean) => void;
  refresh: () => Promise<void>;
}

const JarvisContext = createContext<Ctx | null>(null);
export const useJarvis = () => {
  const c = useContext(JarvisContext);
  if (!c) throw new Error("useJarvis hors de JarvisProvider");
  return c;
};

export const GREETING = "Bonjour Monsieur. Je suis prêt à vous assister.";

export function JarvisProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = usePrefs();
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [online, setOnline] = useState(false);
  const [needsToken, setNeedsToken] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmations, setConfirmations] = useState<ConfirmRequest[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const convRef = useRef<string | null>(null);
  convRef.current = conversationId;

  const toast = useCallback((text: string, level: Toast["level"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, level, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5200);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const confirm = useCallback((c: Omit<ConfirmRequest, "id">) => {
    setConfirmations((q) => [...q, { ...c, id: crypto.randomUUID() }]);
  }, []);
  const resolveConfirm = useCallback(async (id: string, ok: boolean) => {
    const c = confirmations.find((x) => x.id === id);
    setConfirmations((q) => q.filter((x) => x.id !== id));
    if (c && ok) {
      try { await c.run(); } catch (e) { toast((e as Error).message, "alerte"); }
    }
  }, [confirmations, toast]);

  const refresh = useCallback(async () => {
    try {
      const [sys, notes, tk, convs] = await Promise.all([
        api.get<SystemStatus>("/system"), api.get<Notification[]>("/notifications"),
        api.get<Task[]>("/tasks"), api.get<ConversationSummary[]>("/conversations"),
      ]);
      setSystem(sys); setNotifications(notes); setTasks(tk); setConversations(convs); setOnline(true); setNeedsToken(false);
    } catch (e) {
      setOnline(false);
      setNeedsToken(e instanceof AuthError);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 20000);
    return () => clearInterval(t);
  }, [refresh]);

  // Rappels arrivés à échéance → notification locale + annonce vocale.
  const announced = useRef(new Set<string>());
  const { speak: rawSpeak, cancel: cancelSpeech, speaking, voices } = useSynthesis(prefs, (m) => toast(m, "alerte"));
  useEffect(() => {
    const check = () => {
      const nowMs = Date.now();
      for (const t of tasks) {
        if (t.done || !t.due || announced.current.has(t.id)) continue;
        const due = Date.parse(t.due);
        if (!Number.isNaN(due) && due <= nowMs && nowMs - due < 6 * 3600e3 && t.due.includes("T")) {
          announced.current.add(t.id);
          toast(`Rappel : ${t.title}`, "alerte");
          if (prefs.autoSpeak) rawSpeak(`Monsieur, un rappel : ${t.title}.`);
        }
      }
    };
    check();
    const i = setInterval(check, 30000);
    return () => clearInterval(i);
  }, [tasks, toast, rawSpeak, prefs.autoSpeak]);

  const handleConfirm = useCallback((a: PendingAction) => {
    confirm({
      label: a.label, danger: true,
      run: async () => {
        await api.del(a.kind === "delete_task" ? `/tasks/${a.targetId}` : `/memory/${a.targetId}`);
        toast(a.kind === "delete_task" ? "Tâche supprimée." : "Souvenir effacé.", "succès");
        refresh();
      },
    });
  }, [confirm, toast, refresh]);

  const send = useCallback(async (text: string, opts?: { speak?: boolean }) => {
    const msg = text.trim();
    if (!msg) return;
    abortRef.current?.abort();
    cancelSpeech();
    const ac = new AbortController();
    abortRef.current = ac;
    const at = new Date().toISOString();
    setMessages((m) => [...m, { role: "user", content: msg, at }, { role: "assistant", content: "", at, tools: [] }]);
    setThinking(true);

    const patchLast = (f: (m: ChatMessage) => ChatMessage) =>
      setMessages((all) => all.map((m, i) => (i === all.length - 1 ? f(m) : m)));

    let full = "";
    let failed = false;
    await streamChat(msg, convRef.current, {
      onMeta: ({ conversationId }) => setConversationId(conversationId),
      onDelta: (t) => { full += t; patchLast((m) => ({ ...m, content: m.content + t })); },
      onTool: (tr) => patchLast((m) => ({ ...m, tools: [...(m.tools ?? []), tr] })),
      onConfirm: handleConfirm,
      onError: (message) => { failed = true; patchLast((m) => ({ ...m, content: message, error: true })); toast(message, "alerte"); },
      onDone: () => {},
    }, ac.signal);

    setThinking(false);
    refresh();
    if (!failed && full.trim() && (opts?.speak ?? false) && prefs.autoSpeak && !ac.signal.aborted) rawSpeak(full);
  }, [cancelSpeech, handleConfirm, toast, refresh, prefs.autoSpeak, rawSpeak]);

  const handleHeard = (t: string) => {
    if (/^(bonjour|salut|hello)?\s*(jarvis)?[\s.!]*$/i.test(t)) { rawSpeak(GREETING); return; }
    send(t, { speak: true });
  };
  const recognition = useRecognition({
    wakeWord: prefs.wakeWord,
    onFinal: (t) => {
      if (recognition.mode.current === "command") recognition.stop();
      handleHeard(t);
    },
    onError: (m) => toast(m, "alerte"),
  });
  // Transcription locale par OpenJarvis (Whisper) quand elle est choisie dans SETTINGS.
  const recorder = useRecorder({ onFinal: handleHeard, onError: (m) => toast(m, "alerte") });
  const useOJ = prefs.sttEngine === "openjarvis";

  // Mode « mot d'activation » : écoute continue tant qu'il est activé.
  useEffect(() => {
    if (prefs.wakeWord) recognition.start("wake");
    else if (recognition.mode.current === "wake") recognition.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.wakeWord]);

  const listen = useCallback(() => {
    if (useOJ) {
      if (recorder.listening) { recorder.stop(); return; }
      cancelSpeech();
      recorder.start();
      return;
    }
    if (recognition.listening && recognition.mode.current === "command") { recognition.stop(); return; }
    cancelSpeech();
    recognition.start("command");
  }, [useOJ, recorder, recognition, cancelSpeech]);

  const stopAll = useCallback(() => {
    abortRef.current?.abort();
    cancelSpeech();
    if (recognition.mode.current === "command") recognition.stop();
    recorder.stop(true);
    setThinking(false);
  }, [cancelSpeech, recognition, recorder]);

  const commandListening = useOJ ? recorder.listening : recognition.listening && recognition.mode.current === "command";
  const interim = useOJ ? (recorder.listening ? "" : recorder.status) : recognition.interim;
  const levels = useAudioLevels(commandListening);

  const state: JarvisState =
    commandListening ? "listening" : recorder.status ? "thinking" :
    thinking ? "thinking" : speaking ? "speaking" : "idle";

  const newConversation = useCallback(() => { stopAll(); setConversationId(null); setMessages([]); }, [stopAll]);
  const openConversation = useCallback(async (id: string) => {
    stopAll();
    try {
      const c = await api.get<Conversation>(`/conversations/${id}`);
      setConversationId(c.id); setMessages(c.messages);
    } catch (e) { toast((e as Error).message, "alerte"); }
  }, [stopAll, toast]);
  const deleteConversation = useCallback(async (id: string) => {
    await api.del(`/conversations/${id}`);
    if (convRef.current === id) newConversation();
    refresh();
  }, [newConversation, refresh]);

  const value = useMemo<Ctx>(() => ({
    prefs, setPrefs, state, messages, conversationId, conversations, notifications, tasks, system, online, needsToken,
    send, stopAll, newConversation, openConversation, deleteConversation,
    listen, listening: commandListening, interim, levels,
    speak: (t) => rawSpeak(t), voices,
    toast, toasts, dismissToast, confirm, confirmations, resolveConfirm, refresh,
  }), [prefs, setPrefs, state, messages, conversationId, conversations, notifications, tasks, system, online, needsToken,
    send, stopAll, newConversation, openConversation, deleteConversation, listen, commandListening,
    interim, levels, rawSpeak, voices, toast, toasts, dismissToast, confirm, confirmations, resolveConfirm, refresh]);

  return <JarvisContext.Provider value={value}>{children}</JarvisContext.Provider>;
}
