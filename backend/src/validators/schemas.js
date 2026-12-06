import { z } from 'zod';

export const ROLES = ['cliente', 'tecnico', 'admin'];
export const STATUS_ASSINATURA = ['ativa', 'trial', 'suspensa'];
export const STATUS_CHAMADO = [
  'aberto',
  'em_andamento',
  'aguardando_cliente',
  'resolvido',
  'fechado',
];
export const PRIORIDADES = ['baixa', 'media', 'alta', 'urgente'];

export const registerSchema = z.object({
  empresa_slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Empresa não informada.')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug da empresa inválido.'),
  nome: z.string().trim().min(3, 'Nome deve ter pelo menos 3 caracteres.').max(120),
  email: z.string().trim().email('Informe um e-mail válido.').max(180),
  senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.').max(100),
});

export const registerCompanySchema = z.object({
  empresa_nome: z
    .string()
    .trim()
    .min(2, 'Nome da empresa deve ter pelo menos 2 caracteres.')
    .max(120),
  empresa_slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Slug deve ter pelo menos 2 caracteres.')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'O slug deve conter apenas letras minúsculas, números e hífen.'),
  status_assinatura: z
    .enum(STATUS_ASSINATURA, { message: 'Status de assinatura inválido.' })
    .optional()
    .default('ativa'),
  cor_primaria: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Informe uma cor hexadecimal válida (ex.: #4f46e5).')
    .default('#4f46e5'),
  nome: z.string().trim().min(3, 'Nome do administrador deve ter pelo menos 3 caracteres.').max(120),
  email: z.string().trim().email('Informe um e-mail válido.').max(180),
  senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.').max(100),
});

export const updateCompanySchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres.').max(120).optional(),
    cor_primaria: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida. Use formato #RRGGBB.')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo da empresa para atualizar.',
  });

export const adminUpdateCompanySchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres.').max(120).optional(),
    status_assinatura: z.enum(STATUS_ASSINATURA, { message: 'Status inválido.' }).optional(),
    cor_primaria: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida. Use formato #RRGGBB.')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo da empresa para atualizar.',
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  senha: z.string().min(1, 'Informe a senha.'),
});

export const createUserSchema = z.object({
  nome: z.string().trim().min(3, 'Nome deve ter pelo menos 3 caracteres.').max(120),
  email: z.string().trim().email('Informe um e-mail válido.').max(180),
  senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.').max(100),
  role: z.enum(ROLES, { message: 'Role inválida. Escolha cliente, tecnico ou admin.' }),
  ativo: z.boolean().optional().default(true),
});

export const updateUserSchema = z
  .object({
    nome: z.string().trim().min(3, 'Nome deve ter pelo menos 3 caracteres.').max(120).optional(),
    role: z.enum(ROLES, { message: 'Role inválida.' }).optional(),
    ativo: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const categorySchema = z.object({
  nome: z.string().trim().min(2, 'Nome da categoria deve ter pelo menos 2 caracteres.').max(80),
  descricao: z.string().trim().max(500).optional().nullable(),
  sla_horas: z.coerce
    .number()
    .int('SLA deve ser um número inteiro de horas.')
    .min(1, 'SLA mínimo é 1 hora.')
    .max(720, 'SLA máximo é 720 horas.'),
  ativo: z.boolean().optional().default(true),
});

export const createTicketSchema = z.object({
  titulo: z.string().trim().min(5, 'Título deve ter pelo menos 5 caracteres.').max(160),
  descricao: z.string().trim().min(10, 'Descreva o problema com pelo menos 10 caracteres.'),
  categoria_id: z.coerce.number().int().positive('Selecione uma categoria válida.'),
  prioridade: z.enum(PRIORIDADES, { message: 'Prioridade inválida.' }).default('media'),
});

export const updateTicketSchema = z
  .object({
    status: z.enum(STATUS_CHAMADO, { message: 'Status inválido.' }).optional(),
    prioridade: z.enum(PRIORIDADES, { message: 'Prioridade inválida.' }).optional(),
    categoria_id: z.coerce.number().int().positive('Categoria inválida.').optional(),
    tecnico_id: z.union([z.coerce.number().int().positive(), z.null()]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar o chamado.',
  });

export const createCommentSchema = z.object({
  mensagem: z.string().trim().min(2, 'A mensagem deve ter pelo menos 2 caracteres.'),
  interno: z.boolean().optional().default(false),
});
