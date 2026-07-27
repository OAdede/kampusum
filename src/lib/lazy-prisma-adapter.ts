import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter } from "next-auth/adapters";
import {
  isDemoSessionToken,
  readDemoSessionDeadline,
} from "@/lib/demo-session-token";
import { getPrisma } from "@/lib/prisma";

function adapter(): Adapter {
  return PrismaAdapter(getPrisma());
}

export function createLazyPrismaAdapter(): Adapter {
  return {
    createUser: (user) => adapter().createUser!(user),
    getUser: (id) => adapter().getUser!(id),
    getUserByEmail: (email) => adapter().getUserByEmail!(email),
    getUserByAccount: (account) => adapter().getUserByAccount!(account),
    updateUser: (user) => adapter().updateUser!(user),
    deleteUser: (id) => adapter().deleteUser!(id),
    linkAccount: (account) => adapter().linkAccount!(account),
    unlinkAccount: (account) => adapter().unlinkAccount!(account),
    createSession: (session) => adapter().createSession!(session),
    getSessionAndUser: async (token) => {
      const isDemoToken = isDemoSessionToken(token);
      const deadline = readDemoSessionDeadline(token, process.env.AUTH_SECRET);
      if (isDemoToken && (deadline === null || deadline <= Date.now())) {
        await adapter().deleteSession!(token);
        return null;
      }
      return adapter().getSessionAndUser!(token);
    },
    updateSession: async (session) => {
      const isDemoToken = isDemoSessionToken(session.sessionToken);
      const deadline = readDemoSessionDeadline(
        session.sessionToken,
        process.env.AUTH_SECRET,
      );
      if (isDemoToken && deadline === null) {
        await adapter().deleteSession!(session.sessionToken);
        return null;
      }
      if (
        deadline !== null &&
        session.expires &&
        session.expires.getTime() > deadline
      ) {
        return adapter().updateSession!({
          ...session,
          expires: new Date(deadline),
        });
      }
      return adapter().updateSession!(session);
    },
    deleteSession: (token) => adapter().deleteSession!(token),
    createVerificationToken: (token) =>
      adapter().createVerificationToken!(token),
    useVerificationToken: (token) => adapter().useVerificationToken!(token),
  };
}
