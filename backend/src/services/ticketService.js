import defaultDb from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { generateProtocol } from '../utils/protocol.js';

const TICKET_SELECT_BASE = `
  SELECT
    c.id,
    c.empresa_id,
    c.protocolo,
    c.titulo,
    c.descricao,
    c.status,
    c.prioridade,
    c.solicitante_id,
    s.nome AS solicitante_nome,
    s.email AS solicitante_email,
    c.tecnico_id,
    t.nome AS tecnico_nome,
    t.email AS tecnico_email,
    c.categoria_id,
    cat.nome AS categoria_nome,
    cat.sla_horas,
    c.criado_em,
    c.atualizado_em,
    c.resolvido_em,
    (SELECT COUNT(*)::int FROM comentarios cm WHERE cm.chamado_id = c.id AND cm.empresa_id = c.empresa_id AND cm.interno = FALSE) AS total_comentarios_publicos
  FROM chamados c
  JOIN usuarios s ON s.id = c.solicitante_id
  LEFT JOIN usuarios t ON t.id = c.tecnico_id
  JOIN categorias cat ON cat.id = c.categoria_id
`;

export function createTicketService(db = defaultDb) {
  async function findTicketSummary(id, empresaId, queryRunner = db) {
    const { rows } = await queryRunner.query(
      `${TICKET_SELECT_BASE} WHERE c.id = $1 AND c.empresa_id = $2`,
      [id, empresaId]
    );
    return rows[0] || null;
  }

  return {
    async listTickets(filters, user) {
      const conditions = ['c.empresa_id = $1'];
      const params = [user.empresa_id];
      let idx = 2;

      if (user.role === 'cliente') {
        conditions.push(`c.solicitante_id = $${idx++}`);
        params.push(user.id);
      } else {
        if (filters.atribuicao === 'meus') {
          conditions.push(`c.tecnico_id = $${idx++}`);
          params.push(user.id);
        } else if (filters.atribuicao === 'sem_responsavel') {
          conditions.push('c.tecnico_id IS NULL');
        }
      }

      if (filters.status) {
        conditions.push(`c.status = $${idx++}`);
        params.push(filters.status);
      }

      if (filters.prioridade) {
        conditions.push(`c.prioridade = $${idx++}`);
        params.push(filters.prioridade);
      }

      if (filters.categoria_id) {
        conditions.push(`c.categoria_id = $${idx++}`);
        params.push(Number(filters.categoria_id));
      }

      if (filters.busca && filters.busca.trim()) {
        const searchTerm = `%${filters.busca.trim()}%`;
        conditions.push(
          `(c.protocolo ILIKE $${idx} OR c.titulo ILIKE $${idx} OR s.nome ILIKE $${idx})`
        );
        params.push(searchTerm);
        idx++;
      }

      const { rows } = await db.query(
        `${TICKET_SELECT_BASE}
         WHERE ${conditions.join(' AND ')}
         ORDER BY
           CASE c.status
             WHEN 'aberto' THEN 1
             WHEN 'em_andamento' THEN 2
             WHEN 'aguardando_cliente' THEN 3
             WHEN 'resolvido' THEN 4
             ELSE 5
           END ASC,
           c.criado_em DESC`,
        params
      );
      return rows;
    },

    async createTicket({ titulo, descricao, categoria_id, prioridade }, user) {
      const catRes = await db.query(
        'SELECT id, nome, ativo FROM categorias WHERE id = $1 AND empresa_id = $2',
        [categoria_id, user.empresa_id]
      );
      if (catRes.rowCount === 0) {
        throw new AppError('Categoria informada não existe nesta empresa.', 400);
      }
      if (!catRes.rows[0].ativo) {
        throw new AppError('A categoria selecionada está desativada.', 400);
      }

      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        let protocolo = await generateProtocol(client, user.empresa_id);
        const dupProto = await client.query(
          'SELECT id FROM chamados WHERE empresa_id = $1 AND protocolo = $2',
          [user.empresa_id, protocolo]
        );
        if (dupProto.rowCount > 0) {
          const suffix = String(Date.now()).slice(-4);
          protocolo = `${protocolo}-${suffix}`;
        }

        const insertRes = await client.query(
          `INSERT INTO chamados (
             empresa_id, protocolo, titulo, descricao, status, prioridade,
             solicitante_id, categoria_id
           )
           VALUES ($1, $2, $3, $4, 'aberto', $5, $6, $7)
           RETURNING id`,
          [user.empresa_id, protocolo, titulo, descricao, prioridade, user.id, categoria_id]
        );

        const newId = insertRes.rows[0].id;

        await client.query(
          `INSERT INTO historico_chamados (
             empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo
           )
           VALUES ($1, $2, $3, 'criacao', NULL, 'aberto')`,
          [user.empresa_id, newId, user.id]
        );

        const created = await findTicketSummary(newId, user.empresa_id, client);
        await client.query('COMMIT');
        return created;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async getTicketById(id, user) {
      const chamado = await findTicketSummary(id, user.empresa_id);
      if (!chamado) {
        throw new AppError('Chamado não encontrado.', 404);
      }

      if (user.role === 'cliente' && chamado.solicitante_id !== user.id) {
        throw new AppError('Você não tem permissão para visualizar este chamado.', 403);
      }

      const commentsSql = `
        SELECT
          cm.id,
          cm.empresa_id,
          cm.chamado_id,
          cm.autor_id,
          u.nome AS autor_nome,
          u.role AS autor_role,
          cm.mensagem,
          cm.interno,
          cm.criado_em
        FROM comentarios cm
        JOIN usuarios u ON u.id = cm.autor_id
        WHERE cm.chamado_id = $1
          AND cm.empresa_id = $2
          ${user.role === 'cliente' ? 'AND cm.interno = FALSE' : ''}
        ORDER BY cm.criado_em ASC, cm.id ASC
      `;

      const historySql = `
        SELECT
          h.id,
          h.empresa_id,
          h.chamado_id,
          h.usuario_id,
          u.nome AS usuario_nome,
          u.role AS usuario_role,
          h.campo_alterado,
          h.valor_anterior,
          h.valor_novo,
          h.criado_em
        FROM historico_chamados h
        JOIN usuarios u ON u.id = h.usuario_id
        WHERE h.chamado_id = $1
          AND h.empresa_id = $2
        ORDER BY h.criado_em DESC, h.id DESC
      `;

      const [commentsRes, historyRes] = await Promise.all([
        db.query(commentsSql, [id, user.empresa_id]),
        db.query(historySql, [id, user.empresa_id]),
      ]);

      return {
        ...chamado,
        comentarios: commentsRes.rows,
        historico: historyRes.rows,
      };
    },

    async updateTicket(id, payload, user) {
      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        const current = await findTicketSummary(id, user.empresa_id, client);
        if (!current) {
          throw new AppError('Chamado não encontrado.', 404);
        }

        if (user.role === 'cliente') {
          if (current.solicitante_id !== user.id) {
            throw new AppError('Você só pode atualizar seus próprios chamados.', 403);
          }

          const hasForbiddenFields =
            payload.prioridade !== undefined ||
            payload.categoria_id !== undefined ||
            payload.tecnico_id !== undefined;

          if (hasForbiddenFields) {
            throw new AppError(
              'Clientes não têm permissão para alterar prioridade, categoria ou técnico.',
              403
            );
          }

          const canClose = current.status === 'resolvido' && payload.status === 'fechado';
          const canReopen =
            (current.status === 'resolvido' || current.status === 'fechado') &&
            payload.status === 'aberto';

          if (!canClose && !canReopen) {
            throw new AppError(
              'Clientes só podem confirmar fechamento de chamado resolvido ou reabrir chamado resolvido/fechado.',
              403
            );
          }
        }

        if (user.role === 'tecnico' && payload.tecnico_id !== undefined) {
          if (payload.tecnico_id !== null && payload.tecnico_id !== user.id) {
            throw new AppError(
              'Técnicos só podem atribuir o chamado a si mesmos. Apenas administradores atribuem a terceiros.',
              403
            );
          }
        }

        let newCategoryName = current.categoria_nome;
        if (payload.categoria_id !== undefined && payload.categoria_id !== current.categoria_id) {
          const catRes = await client.query(
            'SELECT id, nome, ativo FROM categorias WHERE id = $1 AND empresa_id = $2',
            [payload.categoria_id, user.empresa_id]
          );
          if (catRes.rowCount === 0) {
            throw new AppError('Categoria informada não encontrada nesta empresa.', 400);
          }
          if (!catRes.rows[0].ativo) {
            throw new AppError('A categoria selecionada está inativa.', 400);
          }
          newCategoryName = catRes.rows[0].nome;
        }

        let newTechName = current.tecnico_nome;
        if (payload.tecnico_id !== undefined && payload.tecnico_id !== current.tecnico_id) {
          if (payload.tecnico_id === null) {
            newTechName = null;
          } else {
            const techRes = await client.query(
              `SELECT id, nome, role, ativo
               FROM usuarios
               WHERE id = $1 AND empresa_id = $2`,
              [payload.tecnico_id, user.empresa_id]
            );
            if (techRes.rowCount === 0) {
              throw new AppError('Técnico informado não pertence a esta empresa.', 400);
            }
            const tech = techRes.rows[0];
            if (!tech.ativo || (tech.role !== 'tecnico' && tech.role !== 'admin')) {
              throw new AppError('O usuário selecionado não é um técnico ou administrador ativo.', 400);
            }
            newTechName = tech.nome;
          }
        }

        const updates = [];
        const params = [];
        const historyEntries = [];
        let idx = 1;

        if (payload.status !== undefined && payload.status !== current.status) {
          updates.push(`status = $${idx++}`);
          params.push(payload.status);
          historyEntries.push({
            campo: 'status',
            anterior: current.status,
            novo: payload.status,
          });

          if (payload.status === 'resolvido') {
            updates.push('resolvido_em = CURRENT_TIMESTAMP');
          } else if (
            payload.status === 'aberto' ||
            payload.status === 'em_andamento' ||
            payload.status === 'aguardando_cliente'
          ) {
            updates.push('resolvido_em = NULL');
          }
        }

        if (payload.prioridade !== undefined && payload.prioridade !== current.prioridade) {
          updates.push(`prioridade = $${idx++}`);
          params.push(payload.prioridade);
          historyEntries.push({
            campo: 'prioridade',
            anterior: current.prioridade,
            novo: payload.prioridade,
          });
        }

        if (payload.categoria_id !== undefined && payload.categoria_id !== current.categoria_id) {
          updates.push(`categoria_id = $${idx++}`);
          params.push(payload.categoria_id);
          historyEntries.push({
            campo: 'categoria_id',
            anterior: current.categoria_nome,
            novo: newCategoryName,
          });
        }

        if (payload.tecnico_id !== undefined && payload.tecnico_id !== current.tecnico_id) {
          updates.push(`tecnico_id = $${idx++}`);
          params.push(payload.tecnico_id);
          historyEntries.push({
            campo: 'tecnico_id',
            anterior: current.tecnico_nome || null,
            novo: newTechName,
          });
        }

        if (updates.length > 0) {
          params.push(id);
          params.push(user.empresa_id);
          await client.query(
            `UPDATE chamados
             SET ${updates.join(', ')}
             WHERE id = $${idx} AND empresa_id = $${idx + 1}`,
            params
          );

          for (const entry of historyEntries) {
            await client.query(
              `INSERT INTO historico_chamados (
                 empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo
               )
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [user.empresa_id, id, user.id, entry.campo, entry.anterior, entry.novo]
            );
          }
        }

        const updated = await findTicketSummary(id, user.empresa_id, client);
        await client.query('COMMIT');
        return updated;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async assumeTicket(id, user) {
      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        const current = await findTicketSummary(id, user.empresa_id, client);
        if (!current) {
          throw new AppError('Chamado não encontrado.', 404);
        }

        const nextStatus = current.status === 'aberto' ? 'em_andamento' : current.status;

        await client.query(
          `UPDATE chamados
           SET tecnico_id = $1,
               status = $2
           WHERE id = $3 AND empresa_id = $4`,
          [user.id, nextStatus, id, user.empresa_id]
        );

        if (current.tecnico_id !== user.id) {
          await client.query(
            `INSERT INTO historico_chamados (
               empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo
             )
             VALUES ($1, $2, $3, 'tecnico_id', $4, $5)`,
            [user.empresa_id, id, user.id, current.tecnico_nome || null, user.nome]
          );
        }

        if (nextStatus !== current.status) {
          await client.query(
            `INSERT INTO historico_chamados (
               empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo
             )
             VALUES ($1, $2, $3, 'status', $4, $5)`,
            [user.empresa_id, id, user.id, current.status, nextStatus]
          );
        }

        const updated = await findTicketSummary(id, user.empresa_id, client);
        await client.query('COMMIT');
        return updated;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async deleteTicket(id, empresaId) {
      const { rowCount } = await db.query(
        'DELETE FROM chamados WHERE id = $1 AND empresa_id = $2 RETURNING id',
        [id, empresaId]
      );
      if (rowCount === 0) {
        throw new AppError('Chamado não encontrado.', 404);
      }
      return { deleted: true, id };
    },

    async addComment(ticketId, { mensagem, interno = false }, user) {
      const ticketRes = await db.query(
        'SELECT id, solicitante_id FROM chamados WHERE id = $1 AND empresa_id = $2',
        [ticketId, user.empresa_id]
      );
      if (ticketRes.rowCount === 0) {
        throw new AppError('Chamado não encontrado.', 404);
      }

      const ticket = ticketRes.rows[0];

      if (user.role === 'cliente') {
        if (ticket.solicitante_id !== user.id) {
          throw new AppError('Você não tem permissão para comentar neste chamado.', 403);
        }
        if (interno) {
          throw new AppError('Clientes não têm permissão para criar notas internas.', 403);
        }
      }

      const { rows } = await db.query(
        `INSERT INTO comentarios (empresa_id, chamado_id, autor_id, mensagem, interno)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, empresa_id, chamado_id, autor_id, mensagem, interno, criado_em`,
        [user.empresa_id, ticketId, user.id, mensagem, interno]
      );

      await db.query(
        'UPDATE chamados SET atualizado_em = CURRENT_TIMESTAMP WHERE id = $1 AND empresa_id = $2',
        [ticketId, user.empresa_id]
      );

      return {
        ...rows[0],
        autor_nome: user.nome,
        autor_role: user.role,
      };
    },
  };
}
