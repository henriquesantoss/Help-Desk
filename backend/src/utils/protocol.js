export async function generateProtocol(dbClient, empresaId) {
  const year = new Date().getFullYear();
  const { rows } = await dbClient.query(
    'SELECT COUNT(*)::int + 1 AS next_seq FROM chamados WHERE empresa_id = $1',
    [empresaId]
  );
  const seq = Number(rows[0]?.next_seq || 1);
  return `HD-${year}-${String(seq).padStart(4, '0')}`;
}
