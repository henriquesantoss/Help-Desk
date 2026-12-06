import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      campo: issue.path.join('.'),
      mensagem: issue.message,
    }));
    return res.status(400).json({
      error: details[0]?.mensagem || 'Dados inválidos na requisição.',
      details,
    });
  }

  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'Registro duplicado: já existe um item com este identificador único.',
    });
  }

  if (err?.code === '23503') {
    return res.status(400).json({
      error: 'Referência inválida ou registro vinculado a outros dados (chave estrangeira).',
    });
  }

  if (err?.code === '22P02') {
    return res.status(400).json({
      error: 'Formato de parâmetro inválido.',
    });
  }

  if (err?.code === '28P01') {
    return res.status(503).json({
      error: 'Falha de autenticação com o PostgreSQL. Confira DB_PASSWORD no arquivo backend/.env.',
    });
  }

  if (err?.code === '3D000') {
    return res.status(503).json({
      error: 'Banco de dados helpdesk_db ainda não foi criado. Execute "npm run db:setup".',
    });
  }

  if (err?.code === 'ECONNREFUSED') {
    return res.status(503).json({
      error: 'PostgreSQL indisponível em localhost:5432. Verifique se o serviço está em execução.',
    });
  }

  console.error('Erro interno não tratado:', err);
  return res.status(500).json({
    error: 'Erro interno inesperado no servidor.',
  });
}
