import type { PendingAction, ToolTrace } from "./types";

const TOKEN_KEY = "jarvis.token";
export const headers = (): Record<string, string> => {
  const t = localStorage.getItem(TOKEN_KEY);
  return { "Content-Type": "application/json", ...(t ? { "x-jarvis-token": t } : {}) };
};

export class ApiError extends Error {}
/** Le serveur exige JARVIS_ACCESS_TOKEN et le jeton manque ou est faux. */
export class AuthError extends ApiError {}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${url}`, { method, headers: headers(), body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError("Serveur JARVIS injoignable. Le backend est-il démarré ?");
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new AuthError((j as { error?: string }).error ?? "Jeton d'accès requis.");
  if (!r.ok) throw new ApiError((j as { error?: string }).error ?? `Erreur ${r.status}`);
  return j as T;
}

export const api = {
  get: <T>(u: string) => request<T>("GET", u),
  post: <T>(u: string, b?: unknown) => request<T>("POST", u, b ?? {}),
  put: <T>(u: string, b: unknown) => request<T>("PUT", u, b),
  patch: <T>(u: string, b: unknown) => request<T>("PATCH", u, b),
  del: <T>(u: string) => request<T>("DELETE", u),
  setToken: (t: string) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

export interface StreamHandlers {
  onMeta: (m: { conversationId: string }) => void;
  onDelta: (text: string) => void;
  onTool: (t: ToolTrace) => void;
  onConfirm: (a: PendingAction) => void;
  onError: (message: string) => void;
  onDone: (d: { provider: string; model: string }) => void;
}

/** Envoie un message et lit la réponse diffusée (Server-Sent Events via fetch). */
export async function streamChat(message: string, conversationId: string | null, h: StreamHandlers, signal: AbortSignal) {
  let r: Response;
  try {
    r = await fetch("/api/chat", { method: "POST", headers: headers(), body: JSON.stringify({ message, conversationId }), signal });
  } catch (e) {
    if (signal.aborted) return;
    h.onError("Serveur JARVIS injoignable. Lancez `npm run dev` dans le dossier jarvis.");
    return;
  }
  if (!r.ok || !r.body) {
    const j = await r.json().catch(() => ({}));
    h.onError((j as { error?: string }).error ?? `Erreur ${r.status}`);
    return;
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const raw = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const ev = /^event: (.+)$/m.exec(raw)?.[1];
      const data = /^data: (.+)$/m.exec(raw)?.[1];
      if (!ev || !data) continue;
      const d = JSON.parse(data);
      if (ev === "meta") h.onMeta(d);
      else if (ev === "delta") h.onDelta(d.text);
      else if (ev === "tool") h.onTool(d);
      else if (ev === "confirm") h.onConfirm(d);
      else if (ev === "error") h.onError(d.message);
      else if (ev === "done") h.onDone(d);
    }
  }
}
