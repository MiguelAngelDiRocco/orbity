/**
 * Email service using Resend. Falls back to console.log when RESEND_API_KEY is not set.
 */

import { Resend } from 'resend';

const FROM = 'Orbita <onboarding@resend.dev>';

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const client = getClient();

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
      <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 8px;">Orbita</h1>
      <p style="color: #666; margin-bottom: 24px;">Recuperá tu contraseña</p>
      <p>Alguien solicitó restablecer la contraseña de tu cuenta. Si fuiste vos, hacé clic en el botón:</p>
      <a href="${resetUrl}" style="display: inline-block; background: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 24px 0; font-weight: 600;">
        Restablecer contraseña
      </a>
      <p style="color: #999; font-size: 14px;">Este link expira en 1 hora. Si no solicitaste esto, ignorá este email.</p>
    </div>
  `;

  if (!client) {
    console.log('[EMAIL] Password reset email (no RESEND_API_KEY):', { to, resetUrl });
    return;
  }

  await client.emails.send({ from: FROM, to, subject: 'Orbita — Restablecer contraseña', html });
}

export async function sendWelcomeEmail(to: string, username: string) {
  const client = getClient();

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
      <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 8px;">Orbita</h1>
      <p>¡Hola <strong>${username}</strong>! Bienvenido a Orbita.</p>
      <p>Tu mundo multimedia, gamificado. Registrá juegos, series y películas, ganá XP y competí con tus amigos.</p>
      <p style="color: #999; font-size: 14px; margin-top: 24px;">— El equipo de Orbita</p>
    </div>
  `;

  if (!client) {
    console.log('[EMAIL] Welcome email (no RESEND_API_KEY):', { to, username });
    return;
  }

  await client.emails.send({ from: FROM, to, subject: `Bienvenido a Orbita, ${username}!`, html });
}
