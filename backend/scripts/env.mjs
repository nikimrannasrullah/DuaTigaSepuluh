// Loads the repository-level .env (then backend/.env) and fills in safe defaults.
// Used by both the runtime config and the Prisma CLI wrapper so they always agree on DATABASE_URL.
import { config } from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const backendDir = path.resolve(here, '..');
export const repoDir = path.resolve(backendDir, '..');

for (const file of [path.join(repoDir, '.env'), path.join(backendDir, '.env')]) {
  if (fs.existsSync(file)) config({ path: file, override: false, quiet: true });
}

if (!process.env.DATABASE_URL) {
  const dataDir = path.join(repoDir, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  process.env.DATABASE_URL = `file:${path.join(dataDir, 'duatigasepuluh.db')}`;
}
