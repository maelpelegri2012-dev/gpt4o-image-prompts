import { db, persist, newId, now, notify, type Task } from "./lib/store.js";
import { webSearch } from "./lib/search.js";

/** Définition neutre (JSON Schema), traduite par chaque fournisseur IA. */
export interface ToolDef { name: string; description: string; parameters: Record<string, unknown> }

/** Action sensible que l'interface doit faire confirmer par l'utilisateur. */
export interface PendingAction { id: string; kind: "delete_memory" | "delete_task"; targetId: string; label: string }

export interface ToolContext { emitConfirm: (a: PendingAction) => void }

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object", properties, required, additionalProperties: false,
});

export const TOOLS: ToolDef[] = [
  {
    name: "add_task",
    description: "Crée une tâche, un rappel ou un objectif pour l'utilisateur.",
    parameters: obj({
      title: { type: "string", description: "Intitulé court" },
      kind: { type: "string", enum: ["tâche", "rappel", "objectif"] },
      due: { type: "string", description: "Échéance ISO 8601 (date ou date+heure), optionnelle" },
      priority: { type: "string", enum: ["basse", "normale", "haute"] },
      notes: { type: "string" },
    }, ["title"]),
  },
  {
    name: "list_tasks",
    description: "Liste les tâches, rappels et objectifs.",
    parameters: obj({ include_done: { type: "boolean" } }),
  },
  {
    name: "complete_task",
    description: "Marque une tâche comme terminée. task_id peut être l'identifiant complet ou ses 8 premiers caractères.",
    parameters: obj({ task_id: { type: "string" } }, ["task_id"]),
  },
  {
    name: "request_task_deletion",
    description: "Demande à l'utilisateur de confirmer la suppression d'une tâche (la suppression n'a lieu qu'après sa confirmation dans l'interface).",
    parameters: obj({ task_id: { type: "string" } }, ["task_id"]),
  },
  {
    name: "remember",
    description: "Enregistre dans la mémoire persistante une préférence ou information que l'utilisateur a explicitement demandé ou accepté de conserver.",
    parameters: obj({
      content: { type: "string" },
      category: { type: "string", enum: ["préférence", "personnel", "travail", "projet", "autre"] },
    }, ["content"]),
  },
  {
    name: "request_memory_deletion",
    description: "Demande à l'utilisateur de confirmer l'oubli d'un souvenir (suppression après confirmation dans l'interface).",
    parameters: obj({ query: { type: "string", description: "Texte permettant de retrouver le souvenir" } }, ["query"]),
  },
  {
    name: "get_datetime",
    description: "Renvoie la date et l'heure actuelles de l'utilisateur.",
    parameters: obj({}),
  },
];

/** Recherche web locale, utilisée par les fournisseurs sans recherche intégrée. */
export const WEB_SEARCH_TOOL: ToolDef = {
  name: "web_search",
  description: "Recherche des informations récentes sur Internet.",
  parameters: obj({ query: { type: "string" } }, ["query"]),
};

function findTask(id: string): Task | undefined {
  return db.tasks.find((t) => t.id === id || t.id.startsWith(id));
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Exécute un outil. Les entrées sont validées ici : on ne fait jamais confiance au modèle. */
export async function runTool(name: string, input: Record<string, unknown>, ctx: ToolContext): Promise<string> {
  switch (name) {
    case "add_task": {
      const title = str(input.title);
      if (!title) throw new Error("title manquant");
      const kinds = ["tâche", "rappel", "objectif"] as const;
      const prios = ["basse", "normale", "haute"] as const;
      const t: Task = {
        id: newId(), title, notes: str(input.notes), due: str(input.due),
        kind: kinds.find((k) => k === input.kind) ?? "tâche",
        priority: prios.find((p) => p === input.priority) ?? "normale",
        done: false, createdAt: now(),
      };
      db.tasks.unshift(t); persist();
      notify("succès", `${t.kind[0].toUpperCase()}${t.kind.slice(1)} ajouté(e)`, t.title);
      return JSON.stringify({ ok: true, task: t });
    }
    case "list_tasks": {
      const all = input.include_done === true ? db.tasks : db.tasks.filter((t) => !t.done);
      return JSON.stringify(all.slice(0, 50));
    }
    case "complete_task": {
      const t = findTask(str(input.task_id) ?? "");
      if (!t) return JSON.stringify({ ok: false, error: "Tâche introuvable" });
      t.done = true; t.completedAt = now(); persist();
      notify("succès", "Tâche terminée", t.title);
      return JSON.stringify({ ok: true, task: t });
    }
    case "request_task_deletion": {
      const t = findTask(str(input.task_id) ?? "");
      if (!t) return JSON.stringify({ ok: false, error: "Tâche introuvable" });
      ctx.emitConfirm({ id: newId(), kind: "delete_task", targetId: t.id, label: `Supprimer la tâche « ${t.title} » ?` });
      return JSON.stringify({ ok: true, status: "confirmation demandée à l'utilisateur dans l'interface" });
    }
    case "remember": {
      if (!db.settings.memoryEnabled) return JSON.stringify({ ok: false, error: "La mémoire est désactivée dans les réglages." });
      const content = str(input.content);
      if (!content) throw new Error("content manquant");
      if (/\b(?:\d[ -]?){13,19}\b|mot de passe|password/i.test(content)) {
        return JSON.stringify({ ok: false, error: "Information sensible refusée (mot de passe ou numéro de carte)." });
      }
      const m = { id: newId(), content, category: str(input.category) ?? "autre", createdAt: now() };
      db.memory.unshift(m); persist();
      notify("info", "Mémoire mise à jour", content);
      return JSON.stringify({ ok: true, memory: m });
    }
    case "request_memory_deletion": {
      const q = (str(input.query) ?? "").toLowerCase();
      const m = db.memory.find((x) => x.content.toLowerCase().includes(q)) ;
      if (!m) return JSON.stringify({ ok: false, error: "Aucun souvenir correspondant" });
      ctx.emitConfirm({ id: newId(), kind: "delete_memory", targetId: m.id, label: `Oublier « ${m.content} » ?` });
      return JSON.stringify({ ok: true, status: "confirmation demandée à l'utilisateur dans l'interface" });
    }
    case "get_datetime":
      return new Date().toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "medium" });
    case "web_search": {
      const q = str(input.query);
      if (!q) throw new Error("query manquant");
      return JSON.stringify(await webSearch(q));
    }
    default:
      throw new Error(`Outil inconnu : ${name}`);
  }
}
