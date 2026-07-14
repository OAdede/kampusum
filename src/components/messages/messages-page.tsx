import { ConversationList } from "@/components/messages/conversation-list";
import { NoConversationSelected } from "@/components/messages/no-conversation-selected";
import { MessageThread } from "@/components/messages/message-thread";
import { PageHeader } from "@/components/page-header";
import { getMessageHub } from "@/lib/social-data";
import type { MessageHub } from "@/lib/social-types";

export async function MessagesPage({ conversationId, initialHub }: { conversationId?: string; initialHub?: MessageHub }) {
  const hub = initialHub || await getMessageHub(conversationId);
  return (
    <>
      <PageHeader eyebrow="Özel ve karşılıklı" title="Mesajlar" description="Yalnızca kabul edilmiş kampüs bağlantılarınla bire bir konuşabilirsin." />
      <div className="overflow-hidden rounded-[26px] border border-[#dfe5ef] bg-white shadow-[0_18px_60px_rgba(19,33,60,0.06)] md:grid md:grid-cols-[340px_minmax(0,1fr)]">
        <aside className={`${hub.activeConversation ? "hidden md:block" : "block"} border-r border-[#e6eaf1]`}><div className="border-b border-[#e6eaf1] px-5 py-4"><p className="font-heading text-base font-bold text-[#13213c]">Sohbetler</p><p className="mt-1 text-[10px] font-semibold text-[#8792a6]">{hub.conversations.length} aktif bağlantı</p></div><ConversationList items={hub.conversations} activeId={hub.activeConversation?.id} /></aside>
        {hub.activeConversation ? <MessageThread conversation={hub.activeConversation} initialMessages={hub.messages} viewerId={hub.viewerId} /> : <NoConversationSelected />}
      </div>
    </>
  );
}
