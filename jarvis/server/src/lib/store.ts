import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config, type ProviderId } from "../config.js";

export interface MemoryFact { id: string; content: string; category: string; createdAt: string }
export interface Task {
  id: string; title: string; notes?: string; due?: string;
  priority: "basse" | "normale" | "haute"; kind: "tâche" | "rappel" | "objectif";
  done: boolean; createdAt: string; completedAt?: string;
}
export interface ChatMessage { role: "user" | "assistant"; content: string; at: string }
export interface Conversation { id: string; title: string; createdAt: string; updatedAt: string; messages: ChatMessage[] }
export interface Notification { id: string; level: "info" | "succès" | "alerte"; title: string; body?: string; at: string; read: boolean }
export interface Settings {
  provider: ProviderId;
  models: Partial<Record<ProviderId, string>>;
  userName: string;
  memoryEnabled: boolean;
}

interface Db {
  memory: MemoryFact[]; tasks: Task[]; conversations: Conversation[];
  notifications: Notification[]; settings: Settings;
}

const file = path.join(config.dataDir, "jarvis-db.json");

function fresh(): Db {
  return {
    memory: [], tasks: [], conversations: [], notifications: [],
    settings: { provider: config.defaultProvider, models: {}, userName: "Monsieur", memoryEnabled: true },
  };
}

function load(): Db {
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<Db>;
    const base = fresh();
    return { ...base, ...raw, settings: { ...base.settings, ...(raw.settings ?? {}) } };
  } catch {
    return fresh();
  }
}

export const db: Db = load();

let timer: NodeJS.Timeout | null = null;
/** Écriture atomique et regroupée sur disque. */
export function persist() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    fs.mkdirSync(config.dataDir, { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
  }, 150);
}

export const newId = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

export function notify(level: Notification["level"], title: string, body?: string) {
  const n: Notification = { id: newId(), level, title, body, at: now(), read: false };
  db.notifications.unshift(n);
  db.notifications = db.notifications.slice(0, 100);
  persist();
  return n;
}
