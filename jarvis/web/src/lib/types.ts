export type ProviderId = "anthropic" | "openai" | "openjarvis";
export interface MemoryFact { id: string; content: string; category: string; createdAt: string }
export interface Task {
  id: string; title: string; notes?: string; due?: string;
  priority: "basse" | "normale" | "haute"; kind: "tâche" | "rappel" | "objectif";
  done: boolean; createdAt: string; completedAt?: string;
}
export interface ChatMessage { role: "user" | "assistant"; content: string; at: string; tools?: ToolTrace[]; error?: boolean }
export interface ToolTrace { name: string; phase: "start" | "end"; detail?: string }
export interface ConversationSummary { id: string; title: string; createdAt: string; updatedAt: string; count: number }
export interface Conversation { id: string; title: string; messages: ChatMessage[] }
export interface Notification { id: string; level: "info" | "succès" | "alerte"; title: string; body?: string; at: string; read: boolean }
export interface Settings { provider: ProviderId; models: Partial<Record<ProviderId, string>>; userName: string; memoryEnabled: boolean }
export interface ProviderStatus { id: ProviderId; label: string; model: string; configured: boolean; reachable: boolean | null; setupHint: string }
export interface SystemStatus {
  active: ProviderId; providers: ProviderStatus[]; uptimeSec: number; node: string; memoryMb: number;
  counts: { memory: number; tasks: number; conversations: number };
}
export interface SearchResult { title: string; url: string; snippet: string; source: string }
export interface PendingAction { id: string; kind: "delete_memory" | "delete_task"; targetId: string; label: string }
export interface VoiceStatus {
  tts: { available: boolean; backend?: string; voice_id?: string; reason?: string };
  stt: { available: boolean; backend?: string; reason?: string };
}
export type JarvisState = "idle" | "listening" | "thinking" | "speaking";
