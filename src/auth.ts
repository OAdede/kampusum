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

// An Auth.js session can exist without the LinkedIn provider being configured:
// the restricted demo-student login issues a database session directly. Session
// resolution must therefore key off AUTH_SECRET, not the OAuth credentials.
export function isAuthSessionConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET);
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
  pages: { signIn: "/giris", error: "/giris" },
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
