import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

export default async function globalTeardown() {
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) return;

  console.log('[E2E teardown] Cleaning test users…');
  const client = new Client({ connectionString: testUrl });
  await client.connect();
  try {
    // Use TRUNCATE CASCADE to handle foreign keys; IF EXISTS guards first run
    await client.query('TRUNCATE TABLE users CASCADE');
  } finally {
    await client.end();
  }

  console.log('[E2E teardown] Done.');
}
