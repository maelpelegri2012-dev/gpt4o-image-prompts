import { History, MessageSquare, Plus } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Panel } from "../components/Panel";
import { ChatView } from "../components/Chat";
import { Core } from "../components/Core";
import { ConversationList } from "./shared";

export function ChatModule() {
  const { newConversation, state, levels, system } = useJarvis();
  const active = system?.providers.find((p) => p.id === system.active);
  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Conversations" icon={<History size={14} />} className="hidden lg:flex"
        actions={<button className="btn !px-2 !py-1 text-xs" onClick={newConversation}><Plus size={14} /> Nouvelle</button>}>
        <div className="scroll-thin h-full overflow-y-auto"><ConversationList /></div>
      </Panel>
      <Panel title="AI Chat" icon={<MessageSquare size={14} />} className="h-[calc(100dvh-190px)] md:h-auto"
        actions={
          <div className="flex items-center gap-3">
            {active && <span className="hidden text-xs text-frost/45 sm:inline">{active.label} · {active.model}</span>}
            <div className="pointer-events-none -my-2"><Core state={state} levels={levels} size={40} /></div>
            <button className="btn !px-2 !py-1 text-xs lg:hidden" onClick={newConversation}><Plus size={14} /></button>
          </div>
        }>
        <ChatView />
      </Panel>
    </div>
  );
}
