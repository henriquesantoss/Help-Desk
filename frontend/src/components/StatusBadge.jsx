import React from 'react';

export const ROLE_LABELS = {
  admin: 'Administrador',
  tecnico: 'Técnico',
  cliente: 'Cliente',
};

export const STATUS_LABELS = {
  aberto: 'Aberto',
  em_andamento: 'Em andamento',
  aguardando_cliente: 'Aguardando cliente',
  resolvido: 'Resolvido',
  fechado: 'Fechado',
};

export const PRIORITY_LABELS = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function RoleBadge({ role }) {
  return (
    <span className={`badge badge-role-${role}`}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-status-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ prioridade }) {
  return (
    <span className={`badge badge-prio-${prioridade}`}>
      {PRIORITY_LABELS[prioridade] || prioridade}
    </span>
  );
}
