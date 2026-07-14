import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessagesPage } from "@/components/messages/messages-page";
import { getMessageHub } from "@/lib/social-data";

export const metadata: Metadata = { title: "Sohbet" };

export default async function ConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params;
  const hub = await getMessageHub(conversationId);
  if (!hub.activeConversation) notFound();
  return <MessagesPage conversationId={conversationId} initialHub={hub} />;
}
