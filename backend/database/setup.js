import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(backendDir, '.env') });

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT || 5432);
const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD ?? '';
const DB_NAME = process.env.DB_NAME || 'helpdesk_db';
const resetRequested = process.argv.includes('--reset');

function validateDbIdentifier(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(
      `Nome de banco inválido ("${name}"). Use apenas letras, números e underline, começando por letra ou underline.`
    );
  }
}

function handleConnectionError(error) {
  if (error?.code === '28P01') {
    console.error('\n❌ Erro de autenticação no PostgreSQL (código 28P01).');
    console.error('   A senha configurada em backend/.env (DB_PASSWORD) não confere com o usuário "' + DB_USER + '".');
    console.error('   👉 Abra o arquivo backend/.env, coloque a senha que você definiu ao instalar o PostgreSQL e rode novamente: npm run db:setup\n');
    return;
  }

  if (error?.code === 'ECONNREFUSED') {
    console.error(`\n❌ Não foi possível conectar ao PostgreSQL em ${DB_HOST}:${DB_PORT} (ECONNREFUSED).`);
    console.error('   👉 Verifique nos Serviços do Windows se o serviço "postgresql-x64-18" está em execução e confira DB_HOST/DB_PORT em backend/.env.\n');
    return;
  }

  console.error('\n❌ Falha ao configurar o banco de dados:', error?.message || error);
}

async function ensureDatabaseExists() {
  validateDbIdentifier(DB_NAME);

  const adminClient = new Client({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const existsResult = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [DB_NAME]
    );

    if (existsResult.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`✅ Banco de dados "${DB_NAME}" criado com sucesso.`);
    } else {
      console.log(`ℹ️ Banco de dados "${DB_NAME}" já existe.`);
    }
  } finally {
    await adminClient.end();
  }
}

async function applySchemaAndSeed() {
  const dbClient = new Client({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  await dbClient.connect();
  try {
    if (resetRequested) {
      console.log('🧹 Modo --reset ativo: removendo tabelas existentes...');
      await dbClient.query(
        'DROP TABLE IF EXISTS historico_chamados, comentarios, chamados, categorias, usuarios, empresas CASCADE;'
      );
    }

    const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    const seedSql = await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8');

    console.log('📐 Aplicando schema.sql...');
    await dbClient.query(schemaSql);

    console.log('🌱 Aplicando seed.sql...');
    await dbClient.query(seedSql);

    const tables = [
      'empresas',
      'usuarios',
      'categorias',
      'chamados',
      'comentarios',
      'historico_chamados',
    ];
    console.log('\n📊 Resumo das 6 tabelas Multi-Tenant no PostgreSQL:');
    for (const table of tables) {
      const { rows } = await dbClient.query(`SELECT COUNT(*)::int AS total FROM ${table}`);
      console.log(`   - ${table}: ${rows[0].total} registro(s)`);
    }
    console.log('\n✅ Banco de dados configurado e populado com sucesso!\n');
  } finally {
    await dbClient.end();
  }
}

async function main() {
  if (!DB_PASSWORD || DB_PASSWORD === 'SUA_SENHA_POSTGRES') {
    console.warn('\n⚠️ Atenção: DB_PASSWORD em backend/.env ainda está com o valor padrão "SUA_SENHA_POSTGRES".');
    console.warn('   Tentando conectar mesmo assim; se falhar, atualize backend/.env com a sua senha do PostgreSQL.\n');
  }

  try {
    await ensureDatabaseExists();
    await applySchemaAndSeed();
  } catch (error) {
    handleConnectionError(error);
    process.exitCode = 1;
  }
}

main();
