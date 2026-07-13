import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter } from "next-auth/adapters";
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
    getSessionAndUser: (token) => adapter().getSessionAndUser!(token),
    updateSession: (session) => adapter().updateSession!(session),
    deleteSession: (token) => adapter().deleteSession!(token),
    createVerificationToken: (token) =>
      adapter().createVerificationToken!(token),
    useVerificationToken: (token) => adapter().useVerificationToken!(token),
  };
}
