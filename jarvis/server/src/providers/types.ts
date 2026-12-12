import type { ToolDef, ToolContext } from "../tools.js";

export interface TurnMessage { role: "user" | "assistant"; content: string }

export interface ChatEvents {
  onText: (delta: string) => void;
  onTool: (name: string, phase: "start" | "end", detail?: string) => void;
}

export interface ChatRequest extends ChatEvents {
  system: string;          // partie stable
  context: string;         // partie variable (date, mémoire…)
  messages: TurnMessage[];
  tools: ToolDef[];
  toolCtx: ToolContext;
  signal: AbortSignal;
}

export interface ChatProvider {
  id: string;
  label: string;
  model: string;
  configured: boolean;
  /** Message affiché si le fournisseur n'est pas configuré. */
  setupHint: string;
  /** Lance un tour de conversation (boucle d'outils comprise) ; renvoie le texte final. */
  chat(req: ChatRequest): Promise<string>;
}

export const MAX_TOOL_ROUNDS = 8;
