import { app } from './app.js';
import { checkDatabaseConnection } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  try {
    await checkDatabaseConnection();
    console.log('✅ Conexão com PostgreSQL estabelecida.');
  } catch (error) {
    console.warn('⚠️ Servidor iniciado sem conexão ativa com o PostgreSQL:', error?.message || error);
    console.warn('   Verifique backend/.env e rode "npm run db:setup" para criar o banco e as tabelas.');
  }

  app.listen(env.port, () => {
    console.log(`🚀 API HelpDesk Pro rodando em http://localhost:${env.port}`);
  });
}

bootstrap();
