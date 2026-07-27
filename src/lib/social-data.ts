import "server-only";

import { demoCampusPeople } from "@/lib/campus-people";
import { initials } from "@/lib/campus-format-core";
import { getDemoState } from "@/lib/demo-store";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { messagePreview } from "@/lib/social-core";
import type {
  ConnectionHub,
  ConnectionItem,
  ConversationSummary,
  DirectMessageItem,
  MessageHub,
  SocialPerson,
} from "@/lib/social-types";
import { getCampusExperienceViewer } from "@/lib/viewer";
import type { Viewer } from "@/lib/mock-data";

const personSelect = {
  id: true,
  name: true,
  image: true,
  headline: true,
  department: true,
} as const;

function toSocialPerson(person: {
  id: string;
  name: string | null;
  image: string | null;
  headline: string | null;
  department: string | null;
}): SocialPerson {
  const name = person.name || "Kampüs kullanıcısı";
  return {
    id: person.id,
    name,
    image: person.image,
    initials: initials(name) || "KÜ",
    headline: person.headline || "Kampüs profilini oluşturuyor",
    department: person.department || "Bölüm bilgisi eklenmedi",
  };
}

function demoPerson(userId: string): SocialPerson | null {
  const person = demoCampusPeople.find((item) => item.id === userId);
  return person
    ? {
        id: person.id,
        name: person.name,
        image: person.image,
        initials: person.initials,
        headline: person.headline,
        department: person.department,
      }
    : null;
}

function sortByUpdated(items: ConnectionItem[]): ConnectionItem[] {
  return items.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getConnectionHub(): Promise<ConnectionHub> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted) return { accepted: [], incoming: [], outgoing: [] };

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    if (viewer.id !== "demo-student") return { accepted: [], incoming: [], outgoing: [] };
    const state = await getDemoState();
    const items = state.connections.flatMap<ConnectionItem>((connection) => {
      if (connection.status === "DECLINED") return [];
      const otherId = connection.requesterId === viewer.id ? connection.recipientId : connection.requesterId;
      const person = demoPerson(otherId);
      if (!person) return [];
      return [{
        id: connection.id,
        status: connection.status,
        direction: connection.requesterId === viewer.id ? "OUTGOING" : "INCOMING",
        conversationId: connection.conversationId,
        person,
        updatedAt: connection.updatedAt,
      }];
    });
    return {
      accepted: sortByUpdated(items.filter((item) => item.status === "ACCEPTED")),
      incoming: sortByUpdated(items.filter((item) => item.status === "PENDING" && item.direction === "INCOMING")),
      outgoing: sortByUpdated(items.filter((item) => item.status === "PENDING" && item.direction === "OUTGOING")),
    };
  }

  const prisma = getPrisma();
  const [connections, blocks] = await Promise.all([
    prisma.connection.findMany({
      where: {
        universityId: viewer.university.id,
        status: { in: ["PENDING", "ACCEPTED"] },
        OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: {
        id: true,
        requesterId: true,
        recipientId: true,
        status: true,
        updatedAt: true,
        requester: { select: personSelect },
        recipient: { select: personSelect },
        conversation: { select: { id: true } },
      },
    }),
    prisma.userBlock.findMany({
      where: { OR: [{ blockerId: viewer.id }, { blockedId: viewer.id }] },
      select: { blockerId: true, blockedId: true },
    }),
  ]);
  const hiddenIds = new Set(blocks.map((block) => block.blockerId === viewer.id ? block.blockedId : block.blockerId));
  const items = connections.flatMap<ConnectionItem>((connection) => {
    const outgoing = connection.requesterId === viewer.id;
    const person = outgoing ? connection.recipient : connection.requester;
    if (hiddenIds.has(person.id)) return [];
    return [{
      id: connection.id,
      status: connection.status,
      direction: outgoing ? "OUTGOING" : "INCOMING",
      conversationId: connection.conversation?.id || null,
      person: toSocialPerson(person),
      updatedAt: connection.updatedAt.toISOString(),
    }];
  });

  return {
    accepted: items.filter((item) => item.status === "ACCEPTED"),
    incoming: items.filter((item) => item.status === "PENDING" && item.direction === "INCOMING"),
    outgoing: items.filter((item) => item.status === "PENDING" && item.direction === "OUTGOING"),
  };
}

function demoConversationSummary(
  viewerId: string,
  connection: Awaited<ReturnType<typeof getDemoState>>["connections"][number],
  messages: Awaited<ReturnType<typeof getDemoState>>["messages"],
): ConversationSummary | null {
  if (connection.status !== "ACCEPTED" || !connection.conversationId) return null;
  const otherId = connection.requesterId === viewerId ? connection.recipientId : connection.requesterId;
  const person = demoPerson(otherId);
  if (!person) return null;
  const conversationMessages = messages
    .filter((message) => message.conversationId === connection.conversationId)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  const last = conversationMessages.at(-1);
  return {
    id: connection.conversationId,
    person,
    lastMessage: last ? messagePreview(last.body, Boolean(last.deletedAt)) : "Henüz mesaj yok",
    lastMessageAt: last?.createdAt || connection.updatedAt,
    unreadCount: conversationMessages.filter((message) => message.senderId !== viewerId && !message.readAt && !message.deletedAt).length,
  };
}

export async function getMessageHub(selectedConversationId?: string): Promise<MessageHub> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted) {
    return { conversations: [], activeConversation: null, messages: [], viewerId: "" };
  }

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    if (viewer.id !== "demo-student") return { conversations: [], activeConversation: null, messages: [], viewerId: viewer.id };
    const state = await getDemoState();
    const conversations = state.connections
      .map((connection) => demoConversationSummary(viewer.id, connection, state.messages))
      .filter((item): item is ConversationSummary => Boolean(item))
      .sort((left, right) => right.lastMessageAt.localeCompare(left.lastMessageAt));
    const activeConversation = conversations.find((item) => item.id === selectedConversationId) || null;
    const messages: DirectMessageItem[] = activeConversation
      ? state.messages
          .filter((message) => message.conversationId === activeConversation.id)
          .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
          .map((message) => ({
            id: message.id,
            senderId: message.senderId,
            body: message.deletedAt ? "" : message.body,
            createdAt: message.createdAt,
            read: Boolean(message.readAt),
            deleted: Boolean(message.deletedAt),
          }))
      : [];
    return { conversations, activeConversation, messages, viewerId: viewer.id };
  }

  const prisma = getPrisma();
  const [rows, blocks, activeMessageRows] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        universityId: viewer.university.id,
        connection: {
          status: "ACCEPTED",
          OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
          requester: { accountStatus: "ACTIVE" },
          recipient: { accountStatus: "ACTIVE" },
        },
      },
      orderBy: { lastMessageAt: "desc" },
      take: 100,
      select: {
        id: true,
        lastMessageAt: true,
        connection: {
          select: {
            requesterId: true,
            requester: { select: personSelect },
            recipient: { select: personSelect },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { body: true, status: true, deletedAt: true, createdAt: true },
        },
      },
    }),
    prisma.userBlock.findMany({
      where: { OR: [{ blockerId: viewer.id }, { blockedId: viewer.id }] },
      select: { blockerId: true, blockedId: true },
    }),
    // The active thread is keyed by the entry-time param, so load it in parallel
    // with the conversation list. Authorization is enforced at the DB level here
    // (participant of an ACCEPTED connection, both accounts active, same campus)
    // and again by the activeConversation visibility/block gate below.
    selectedConversationId
      ? prisma.directMessage.findMany({
          where: {
            conversationId: selectedConversationId,
            conversation: {
              universityId: viewer.university.id,
              connection: {
                status: "ACCEPTED",
                OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
                requester: { accountStatus: "ACTIVE" },
                recipient: { accountStatus: "ACTIVE" },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: { id: true, senderId: true, body: true, status: true, readAt: true, deletedAt: true, createdAt: true },
        })
      : Promise.resolve([]),
  ]);
  const hiddenIds = new Set(blocks.map((block) => block.blockerId === viewer.id ? block.blockedId : block.blockerId));
  const visibleRows = rows.filter((row) => {
    const other = row.connection.requesterId === viewer.id ? row.connection.recipient : row.connection.requester;
    return !hiddenIds.has(other.id);
  });
  const conversationIds = visibleRows.map((row) => row.id);
  // Per-conversation unread badges via a bounded SQL aggregate instead of
  // loading every unread message row into memory and counting in JS.
  const unreadGroups = conversationIds.length
    ? await prisma.directMessage.groupBy({
        by: ["conversationId"],
        where: {
          conversationId: { in: conversationIds },
          OR: [{ senderId: null }, { senderId: { not: viewer.id } }],
          readAt: null,
          status: "ACTIVE",
        },
        _count: { _all: true },
      })
    : [];
  const unreadCounts = new Map<string, number>();
  for (const group of unreadGroups) unreadCounts.set(group.conversationId, group._count._all);

  const conversations: ConversationSummary[] = visibleRows.map((row) => {
    const other = row.connection.requesterId === viewer.id ? row.connection.recipient : row.connection.requester;
    const last = row.messages[0];
    return {
      id: row.id,
      person: toSocialPerson(other),
      lastMessage: last ? messagePreview(last.body, last.status !== "ACTIVE" || Boolean(last.deletedAt)) : "Henüz mesaj yok",
      lastMessageAt: last?.createdAt.toISOString() || row.lastMessageAt.toISOString(),
      unreadCount: unreadCounts.get(row.id) || 0,
    };
  });
  const activeConversation = conversations.find((item) => item.id === selectedConversationId) || null;
  const messages: DirectMessageItem[] = activeConversation
    ? activeMessageRows.reverse().map((message) => ({
        id: message.id,
        senderId: message.senderId || "deleted-user",
        body: message.status === "ACTIVE" && !message.deletedAt ? message.body : "",
        createdAt: message.createdAt.toISOString(),
        read: Boolean(message.readAt),
        deleted: message.status !== "ACTIVE" || Boolean(message.deletedAt),
      }))
    : [];

  return { conversations, activeConversation, messages, viewerId: viewer.id };
}

export async function getUnreadMessageCount(viewerOverride?: Viewer): Promise<number> {
  const viewer = viewerOverride || await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted) return 0;
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    if (viewer.id !== "demo-student") return 0;
    const state = await getDemoState();
    return state.messages.filter((message) => message.senderId !== viewer.id && !message.readAt && !message.deletedAt).length;
  }
  return getPrisma().directMessage.count({
    where: {
      OR: [{ senderId: null }, { senderId: { not: viewer.id } }],
      readAt: null,
      status: "ACTIVE",
      conversation: {
        universityId: viewer.university.id,
        connection: {
          status: "ACCEPTED",
          OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
          requester: { accountStatus: "ACTIVE" },
          recipient: { accountStatus: "ACTIVE" },
        },
      },
    },
  });
}
