import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';

import defaultDb from './config/db.js';
import { createAuthenticateJWT } from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';

import { createAuthService } from './services/authService.js';
import { createCompanyService } from './services/companyService.js';
import { createUserService } from './services/userService.js';
import { createCategoryService } from './services/categoryService.js';
import { createTicketService } from './services/ticketService.js';
import { createDashboardService } from './services/dashboardService.js';

import { createAuthController } from './controllers/authController.js';
import { createCompanyController } from './controllers/companyController.js';
import { createUserController } from './controllers/userController.js';
import { createCategoryController } from './controllers/categoryController.js';
import { createTicketController } from './controllers/ticketController.js';
import { createDashboardController } from './controllers/dashboardController.js';

import { createAuthRouter } from './routes/authRoutes.js';
import { createCompanyRouter } from './routes/companyRoutes.js';
import { createUserRouter } from './routes/userRoutes.js';
import { createCategoryRouter } from './routes/categoryRoutes.js';
import { createTicketRouter } from './routes/ticketRoutes.js';
import { createDashboardRouter } from './routes/dashboardRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const schemaFilePath = path.resolve(__dirname, '../database/schema.sql');

export function createApp(db = defaultDb) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const authenticateJWT = createAuthenticateJWT(db);

  const authService = createAuthService(db);
  const companyService = createCompanyService(db);
  const userService = createUserService(db);
  const categoryService = createCategoryService(db);
  const ticketService = createTicketService(db);
  const dashboardService = createDashboardService(db);

  const authController = createAuthController(authService);
  const companyController = createCompanyController(companyService);
  const userController = createUserController(userService);
  const categoryController = createCategoryController(categoryService);
  const ticketController = createTicketController(ticketService);
  const dashboardController = createDashboardController(dashboardService);

  app.get('/api/health', async (_req, res) => {
    try {
      await db.checkDatabaseConnection();
      res.json({
        status: 'ok',
        service: 'HelpDesk Pro Multi-Tenant API',
        database: 'connected',
      });
    } catch (error) {
      res.status(503).json({
        status: 'degraded',
        service: 'HelpDesk Pro Multi-Tenant API',
        database: 'disconnected',
        error:
          error?.code === '28P01'
            ? 'Senha do PostgreSQL incorreta em backend/.env.'
            : error?.code === '3D000'
              ? 'Banco helpdesk_db ainda não criado. Execute npm run db:setup.'
              : 'Não foi possível conectar ao PostgreSQL.',
      });
    }
  });

  app.get('/api/docs/schema', async (_req, res, next) => {
    try {
      const sql = await fs.readFile(schemaFilePath, 'utf8');
      res.json({ sql });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', createAuthRouter(authController, authenticateJWT));
  app.use('/api/empresas', createCompanyRouter(companyController, authenticateJWT));
  app.use('/api/usuarios', createUserRouter(userController, authenticateJWT));
  app.use('/api/categorias', createCategoryRouter(categoryController, authenticateJWT));
  app.use('/api/chamados', createTicketRouter(ticketController, authenticateJWT));
  app.use('/api/dashboard', createDashboardRouter(dashboardController, authenticateJWT));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint da API não encontrado.' });
  });

  app.use(errorHandler);

  return app;
}

export const app = createApp(defaultDb);
