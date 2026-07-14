import "server-only";

import { getPrisma } from "@/lib/prisma";
import type { CampusViewer } from "@/lib/viewer";

export async function getConversationForViewer(conversationId: string, viewer: CampusViewer) {
  const prisma = getPrisma();
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      universityId: viewer.university.id,
      connection: {
        status: "ACCEPTED",
        OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }],
        requester: { accountStatus: "ACTIVE" },
        recipient: { accountStatus: "ACTIVE" },
      },
    },
    select: {
      id: true,
      connectionId: true,
      connection: { select: { requesterId: true, recipientId: true } },
    },
  });
  if (!conversation) return null;
  const otherUserId = conversation.connection.requesterId === viewer.id
    ? conversation.connection.recipientId
    : conversation.connection.requesterId;
  const blocked = await prisma.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: viewer.id, blockedId: otherUserId },
        { blockerId: otherUserId, blockedId: viewer.id },
      ],
    },
    select: { blockerId: true },
  });
  return blocked ? null : { id: conversation.id, connectionId: conversation.connectionId, otherUserId };
}
