import type { Metadata } from "next";
import { MessagesPage } from "@/components/messages/messages-page";

export const metadata: Metadata = { title: "Mesajlar" };

export default function MessagesIndexPage() {
  return <MessagesPage />;
}
