import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendDir, '.env') });

export const env = {
  port: Number(process.env.PORT || 3001),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'helpdesk_db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'helpdesk_dev_secret_trocar_em_producao',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
};
