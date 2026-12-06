import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  max: 10,
  idleTimeoutMillis: 30000,
});

export function query(text, params = []) {
  return pool.query(text, params);
}

export function getClient() {
  return pool.connect();
}

export async function checkDatabaseConnection() {
  await pool.query('SELECT 1');
}

export default {
  pool,
  query,
  getClient,
  checkDatabaseConnection,
};
