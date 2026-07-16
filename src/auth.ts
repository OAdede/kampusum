import NextAuth from "next-auth";
import LinkedIn from "next-auth/providers/linkedin";
import { createLazyPrismaAdapter } from "@/lib/lazy-prisma-adapter";
import { hasDatabaseConfig } from "@/lib/prisma";

export function isLinkedInConfigured(): boolean {
  return Boolean(
    process.env.AUTH_SECRET &&
      process.env.AUTH_LINKEDIN_ID &&
      process.env.AUTH_LINKEDIN_SECRET,
  );
}

export function isDemoModeEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_DEMO_MODE !== "false"
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: hasDatabaseConfig() ? createLazyPrismaAdapter() : undefined,
  session: { strategy: hasDatabaseConfig() ? "database" : "jwt" },
  pages: { signIn: "/giris" },
  providers: [LinkedIn],
  trustHost: true,
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token, user }) {
      const userId = user?.id || token?.sub;
      if (session.user && userId) {
        session.user.id = userId;
      }
      return session;
    },
  },
});
