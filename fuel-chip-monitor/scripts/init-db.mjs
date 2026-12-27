import { Client } from 'pg';
import { readFile } from 'node:fs/promises';
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
const client = new Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try { await client.query(await readFile('database/schema.sql','utf8')); }
finally { await client.end(); }
