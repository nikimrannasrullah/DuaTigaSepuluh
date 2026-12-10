#!/usr/bin/env node
// Runs the Prisma CLI with the same environment the server uses.
import { backendDir } from './env.mjs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cli = require.resolve('prisma/build/index.js');
const res = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit', env: process.env, cwd: backendDir });
process.exit(res.status ?? 1);
