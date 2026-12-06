import defaultDb from '../config/db.js';

export function createDashboardService(db = defaultDb) {
  return {
    async getDashboardData(user) {
      const isCliente = user.role === 'cliente';
      const filterWhere = isCliente
        ? 'WHERE empresa_id = $1 AND solicitante_id = $2'
        : 'WHERE empresa_id = $1';
      const filterParams = isCliente ? [user.empresa_id, user.id] : [user.empresa_id];

      const [resumoRes, statusRes, prioridadeRes, categoriaRes, recentesRes] = await Promise.all([
        db.query(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status = 'aberto')::int AS abertos,
             COUNT(*) FILTER (WHERE status = 'em_andamento')::int AS em_andamento,
             COUNT(*) FILTER (WHERE status = 'aguardando_cliente')::int AS aguardando_cliente,
             COUNT(*) FILTER (WHERE status = 'resolvido')::int AS resolvidos,
             COUNT(*) FILTER (WHERE status = 'fechado')::int AS fechados,
             COUNT(*) FILTER (WHERE tecnico_id IS NULL AND status NOT IN ('resolvido', 'fechado'))::int AS sem_responsavel,
             COUNT(*) FILTER (WHERE prioridade IN ('alta', 'urgente') AND status NOT IN ('resolvido', 'fechado'))::int AS criticos_ativos
           FROM chamados
           ${filterWhere}`,
          filterParams
        ),
        db.query(
          `SELECT status, COUNT(*)::int AS total
           FROM chamados
           ${filterWhere}
           GROUP BY status`,
          filterParams
        ),
        db.query(
          `SELECT prioridade, COUNT(*)::int AS total
           FROM chamados
           ${filterWhere}
           GROUP BY prioridade`,
          filterParams
        ),
        db.query(
          `SELECT
             cat.id,
             cat.nome,
             cat.sla_horas,
             COUNT(ch.id)::int AS total
           FROM categorias cat
           LEFT JOIN chamados ch
             ON ch.categoria_id = cat.id
             AND ch.empresa_id = cat.empresa_id
             ${isCliente ? 'AND ch.solicitante_id = $2' : ''}
           WHERE cat.empresa_id = $1 AND cat.ativo = TRUE
           GROUP BY cat.id
           ORDER BY total DESC, cat.nome ASC`,
          filterParams
        ),
        db.query(
          `SELECT
             c.id,
             c.protocolo,
             c.titulo,
             c.status,
             c.prioridade,
             c.criado_em,
             s.nome AS solicitante_nome,
             t.nome AS tecnico_nome,
             cat.nome AS categoria_nome
           FROM chamados c
           JOIN usuarios s ON s.id = c.solicitante_id
           LEFT JOIN usuarios t ON t.id = c.tecnico_id
           JOIN categorias cat ON cat.id = c.categoria_id
           WHERE c.empresa_id = $1
             ${isCliente ? 'AND c.solicitante_id = $2' : ''}
           ORDER BY c.criado_em DESC
           LIMIT 5`,
          filterParams
        ),
      ]);

      let porTecnico = [];
      if (!isCliente) {
        const techRes = await db.query(
          `SELECT
             u.id,
             u.nome,
             u.role,
             COUNT(ch.id)::int AS total_atribuidos,
             COUNT(ch.id) FILTER (WHERE ch.status IN ('aberto', 'em_andamento', 'aguardando_cliente'))::int AS ativos,
             COUNT(ch.id) FILTER (WHERE ch.status IN ('resolvido', 'fechado'))::int AS concluidos
           FROM usuarios u
           LEFT JOIN chamados ch
             ON ch.tecnico_id = u.id
             AND ch.empresa_id = u.empresa_id
           WHERE u.empresa_id = $1 AND u.ativo = TRUE AND u.role IN ('tecnico', 'admin')
           GROUP BY u.id
           ORDER BY ativos DESC, u.nome ASC`,
          [user.empresa_id]
        );
        porTecnico = techRes.rows;
      }

      return {
        role: user.role,
        empresa_id: user.empresa_id,
        resumo: resumoRes.rows[0],
        por_status: statusRes.rows,
        por_prioridade: prioridadeRes.rows,
        por_categoria: categoriaRes.rows,
        por_tecnico: porTecnico,
        recentes: recentesRes.rows,
      };
    },
  };
}
