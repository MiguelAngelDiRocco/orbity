import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { authConfig } from '@/auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Prisma v7 generated client is structurally compatible with @auth/prisma-adapter
  adapter: PrismaAdapter(db as any),
  providers: [
    Google,
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await db.user.findUnique({
          where: { email },
          include: { profile: true },
        });

        if (!user?.passwordHash) {
          return null;
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  events: {
    async createUser({ user }) {
      // Ensure Profile + Streak exist for OAuth users (Credentials creates them in registerUser)
      if (user.id) {
        const existing = await db.profile.findUnique({ where: { userId: user.id } });
        if (!existing) {
          await db.profile.create({
            data: { userId: user.id, totalXp: 0, level: 1, visibility: 'PUBLIC' },
          });
          await db.streak.create({
            data: { userId: user.id, currentDays: 0, longestDays: 0 },
          });
        }
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }

      // Enrich token with profile data from DB (server-side only)
      if (token.id) {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          include: { profile: true },
        });

        if (dbUser) {
          token.username = dbUser.username;
          token.level = dbUser.profile?.level ?? 1;
          token.totalXp = dbUser.profile?.totalXp ?? 0;
        }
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
});
