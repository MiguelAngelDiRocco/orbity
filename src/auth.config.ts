import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';

/**
 * Auth config without the Prisma adapter — safe for Edge Runtime (middleware).
 * The full config with adapter + authorize logic lives in src/auth.ts.
 */
export const authConfig = {
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    Google,
    // Credentials must be declared here for the middleware to recognize it,
    // but the actual authorize logic is in src/auth.ts
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize() {
        // This is a stub — real validation happens in src/auth.ts
        return null;
      },
    }),
  ],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const pathname = nextUrl.pathname;

      // Strip locale prefix
      const strippedPath = pathname.replace(/^\/(es|en)/, '') || '/';

      const publicPages = ['/', '/login', '/register', '/forgot-password', '/reset-password'];
      const isPublicPage = publicPages.includes(strippedPath) || strippedPath.startsWith('/u/');

      if (!isPublicPage && !isLoggedIn) {
        return false; // Redirects to signIn page
      }

      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }

      if (trigger === 'update' && session) {
        token.username = session.username ?? token.username;
        token.level = session.level ?? token.level;
        token.totalXp = session.totalXp ?? token.totalXp;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string | null;
        session.user.level = token.level as number;
        session.user.totalXp = token.totalXp as number;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
