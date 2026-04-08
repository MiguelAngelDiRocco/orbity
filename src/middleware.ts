import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import NextAuth from 'next-auth';
import { routing } from './i18n/routing';
import { authConfig } from './auth.config';

const intlMiddleware = createIntlMiddleware(routing);
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  // Run i18n middleware to handle locale routing
  return intlMiddleware(req);
});

export const config = {
  matcher: ['/', '/(es|en)/:path*'],
};
