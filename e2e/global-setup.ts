import { execSync } from 'child_process';
import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

export default async function globalSetup() {
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) {
    throw new Error('DATABASE_URL_TEST is not set — check .env.local');
  }

  console.log('[E2E setup] Pushing schema to test DB…');
  execSync('npx prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'inherit',
  });

  console.log('[E2E setup] Cleaning test users…');
  const client = new Client({ connectionString: testUrl });
  await client.connect();
  try {
    await client.query('DELETE FROM users');
  } finally {
    await client.end();
  }

  console.log('[E2E setup] Done.');
}
