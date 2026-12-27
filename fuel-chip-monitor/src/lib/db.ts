import { Pool } from 'pg';

const globalDb = globalThis as typeof globalThis & { fuelPool?: Pool };
export const pool = globalDb.fuelPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
});
if (process.env.NODE_ENV !== 'production') globalDb.fuelPool = pool;
