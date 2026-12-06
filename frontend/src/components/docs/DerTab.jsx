import React from 'react';
import { GitFork } from 'lucide-react';

const RELATIONSHIPS = [
  {
    rel: 'EMPRESAS — possui — USUARIOS',
    card: '1 : N',
    fk: 'usuarios.empresa_id → empresas(id)',
    regra: 'Todo usuário pertence a uma empresa contratante; impede exclusão da empresa se houver usuários vinculados (RESTRICT).',
  },
  {
    rel: 'EMPRESAS — define — CATEGORIAS',
    card: '1 : N',
    fk: 'categorias.empresa_id → empresas(id)',
    regra: 'Cada empresa mantém suas próprias categorias e prazos de SLA (ex.: clínica médica vs. empresa de TI).',
  },
  {
    rel: 'EMPRESAS — isola — CHAMADOS',
    card: '1 : N',
    fk: 'chamados.empresa_id → empresas(id)',
    regra: 'Garante isolamento lógico e sequência própria de protocolos HD-ANO-XXXX por empresa.',
  },
  {
    rel: 'USUARIOS — abre — CHAMADOS',
    card: '1 : N',
    fk: 'chamados.solicitante_id → usuarios(id)',
    regra: 'Todo chamado precisa de exatamente 1 solicitante dentro da empresa.',
  },
  {
    rel: 'USUARIOS — atende — CHAMADOS',
    card: '0..1 : N',
    fk: 'chamados.tecnico_id → usuarios(id)',
    regra: 'Um chamado inicia sem técnico (NULL) e pode ser assumido ou atribuído a 1 técnico/admin da mesma empresa.',
  },
  {
    rel: 'CATEGORIAS — classifica — CHAMADOS',
    card: '1 : N',
    fk: 'chamados.categoria_id → categorias(id)',
    regra: 'Cada chamado pertence a 1 categoria, herdando o prazo de SLA em horas.',
  },
  {
    rel: 'CHAMADOS — possui — COMENTARIOS',
    card: '1 : N (CASCADE)',
    fk: 'comentarios.chamado_id → chamados(id)',
    regra: 'Comentários públicos ou notas internas ligados ao chamado e à empresa.',
  },
  {
    rel: 'USUARIOS — escreve — COMENTARIOS',
    card: '1 : N',
    fk: 'comentarios.autor_id → usuarios(id)',
    regra: 'Identifica quem publicou cada mensagem.',
  },
  {
    rel: 'CHAMADOS — gera — HISTORICO_CHAMADOS',
    card: '1 : N (CASCADE)',
    fk: 'historico_chamados.chamado_id → chamados(id)',
    regra: 'Auditoria de criação e mudanças de status, prioridade, categoria ou técnico.',
  },
  {
    rel: 'USUARIOS — registra — HISTORICO_CHAMADOS',
    card: '1 : N',
    fk: 'historico_chamados.usuario_id → usuarios(id)',
    regra: 'Registra qual usuário executou a alteração.',
  },
];

export function DerTab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <h2 className="card-title">
          <GitFork size={18} color="#4f46e5" />
          Diagrama Entidade-Relacionamento (DER Multi-Tenant — 6 Entidades)
        </h2>
        <p style={{ fontSize: 14, color: '#475569', marginBottom: 16 }}>
          A entidade central de isolamento <strong>EMPRESAS</strong> conecta-se às entidades
          operacionais (<strong>USUARIOS</strong>, <strong>CATEGORIAS</strong>,{' '}
          <strong>CHAMADOS</strong>, <strong>COMENTARIOS</strong> e{' '}
          <strong>HISTORICO_CHAMADOS</strong>) garantindo a separação entre clientes SaaS.
        </p>

        <div className="diagram-container">
          <svg
            viewBox="0 0 1040 650"
            width="100%"
            role="img"
            aria-label="Diagrama Entidade-Relacionamento Multi-Tenant"
            style={{ minWidth: 800, display: 'block' }}
          >
            <polyline points="385,75 127,75 127,236" fill="none" stroke="#6d28d9" strokeWidth="2" />
            <polygon points="240,52 288,75 240,98 192,75" fill="#f3e8ff" stroke="#7c3aed" strokeWidth="2" />
            <text x="240" y="79" textAnchor="middle" fill="#5b21b6" fontSize="11" fontWeight="700">possui</text>
            <text x="352" y="67" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="135" y="226" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <line x1="510" y1="132" x2="510" y2="220" stroke="#6d28d9" strokeWidth="2" />
            <polygon points="510,152 554,176 510,200 466,176" fill="#f3e8ff" stroke="#7c3aed" strokeWidth="2" />
            <text x="510" y="180" textAnchor="middle" fill="#5b21b6" fontSize="11" fontWeight="700">isola</text>
            <text x="520" y="147" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="520" y="213" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="635,75 895,75 895,148" fill="none" stroke="#6d28d9" strokeWidth="2" />
            <polygon points="775,52 823,75 775,98 727,75" fill="#f3e8ff" stroke="#7c3aed" strokeWidth="2" />
            <text x="775" y="79" textAnchor="middle" fill="#5b21b6" fontSize="11" fontWeight="700">define</text>
            <text x="646" y="67" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="903" y="139" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <line x1="225" y1="274" x2="405" y2="274" stroke="#475569" strokeWidth="2" />
            <polygon points="315,251 357,274 315,297 273,274" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
            <text x="315" y="278" textAnchor="middle" fill="#312e81" fontSize="11.5" fontWeight="700">abre</text>
            <text x="236" y="266" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="372" y="266" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <line x1="225" y1="348" x2="405" y2="348" stroke="#475569" strokeWidth="2" />
            <polygon points="315,325 357,348 315,371 273,348" fill="#ecfdf5" stroke="#059669" strokeWidth="2" />
            <text x="315" y="352" textAnchor="middle" fill="#065f46" fontSize="11.5" fontWeight="700">atende</text>
            <text x="236" y="340" fill="#0f172a" fontSize="11" fontWeight="700">(0,1)</text>
            <text x="372" y="340" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="790,210 725,210 725,295 635,295" fill="none" stroke="#475569" strokeWidth="2" />
            <polygon points="725,228 770,254 725,280 680,254" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
            <text x="725" y="258" textAnchor="middle" fill="#92400e" fontSize="11" fontWeight="700">classifica</text>
            <text x="756" y="202" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="646" y="287" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="468,412 468,442 330,442 330,472" fill="none" stroke="#475569" strokeWidth="2" />
            <polygon points="400,419 444,442 400,465 356,442" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
            <text x="400" y="446" textAnchor="middle" fill="#312e81" fontSize="11" fontWeight="700">possui</text>
            <text x="476" y="429" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="298" y="465" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="127,390 127,532 220,532" fill="none" stroke="#475569" strokeWidth="2" />
            <polygon points="154,509 200,532 154,555 108,532" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <text x="154" y="536" textAnchor="middle" fill="#075985" fontSize="11" fontWeight="700">escreve</text>
            <text x="135" y="410" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="190" y="523" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="582,412 582,442 735,442 735,472" fill="none" stroke="#475569" strokeWidth="2" />
            <polygon points="658,419 702,442 658,465 614,442" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
            <text x="658" y="446" textAnchor="middle" fill="#312e81" fontSize="11" fontWeight="700">gera</text>
            <text x="550" y="429" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="743" y="465" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <polyline points="62,390 62,616 735,616 735,588" fill="none" stroke="#475569" strokeWidth="2" />
            <polygon points="485,593 534,616 485,639 436,616" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <text x="485" y="620" textAnchor="middle" fill="#075985" fontSize="11" fontWeight="700">registra</text>
            <text x="70" y="410" fill="#0f172a" fontSize="11" fontWeight="700">(1,1)</text>
            <text x="743" y="608" fill="#0f172a" fontSize="11" fontWeight="700">(0,N)</text>

            <rect x="385" y="18" width="250" height="114" rx="10" fill="#ffffff" stroke="#7c3aed" strokeWidth="2.5" />
            <rect x="385" y="18" width="250" height="30" rx="10" fill="#7c3aed" />
            <rect x="385" y="36" width="250" height="12" fill="#7c3aed" />
            <text x="510" y="38" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">EMPRESAS (Tenant)</text>
            <text x="400" y="66" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK), slug (UQ)</text>
            <text x="400" y="84" fill="#334155" fontSize="11.5">• nome, cor_primaria</text>
            <text x="400" y="102" fill="#6d28d9" fontSize="11.5" fontWeight="600">• status_assinatura</text>
            <text x="400" y="120" fill="#334155" fontSize="11.5">• criado_em, atualizado_em</text>

            <rect x="30" y="236" width="195" height="154" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <rect x="30" y="236" width="195" height="30" rx="10" fill="#0f172a" />
            <rect x="30" y="254" width="195" height="12" fill="#0f172a" />
            <text x="127" y="256" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">USUARIOS</text>
            <text x="44" y="284" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK)</text>
            <text x="44" y="302" fill="#7c3aed" fontSize="11.5" fontWeight="600">• empresa_id (FK)</text>
            <text x="44" y="320" fill="#334155" fontSize="11.5">• nome, email (UQ)</text>
            <text x="44" y="338" fill="#334155" fontSize="11.5">• senha_hash</text>
            <text x="44" y="356" fill="#4f46e5" fontSize="11.5" fontWeight="600">• role (cliente|tecnico|admin)</text>
            <text x="44" y="374" fill="#334155" fontSize="11.5">• is_super_admin, ativo</text>

            <rect x="790" y="148" width="215" height="126" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <rect x="790" y="148" width="215" height="30" rx="10" fill="#0f172a" />
            <rect x="790" y="166" width="215" height="12" fill="#0f172a" />
            <text x="897" y="168" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">CATEGORIAS</text>
            <text x="804" y="196" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK)</text>
            <text x="804" y="214" fill="#7c3aed" fontSize="11.5" fontWeight="600">• empresa_id (FK)</text>
            <text x="804" y="232" fill="#334155" fontSize="11.5">• nome (UQ p/ empresa)</text>
            <text x="804" y="250" fill="#334155" fontSize="11.5">• sla_horas (&gt; 0), ativo</text>

            <rect x="405" y="220" width="230" height="192" rx="10" fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
            <rect x="405" y="220" width="230" height="30" rx="10" fill="#4f46e5" />
            <rect x="405" y="238" width="230" height="12" fill="#4f46e5" />
            <text x="520" y="240" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">CHAMADOS</text>
            <text x="418" y="268" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK), protocolo</text>
            <text x="418" y="286" fill="#7c3aed" fontSize="11.5" fontWeight="600">• empresa_id (FK)</text>
            <text x="418" y="304" fill="#334155" fontSize="11.5">• titulo, descricao</text>
            <text x="418" y="322" fill="#334155" fontSize="11.5">• status, prioridade</text>
            <text x="418" y="340" fill="#0284c7" fontSize="11.5" fontWeight="600">• solicitante_id (FK)</text>
            <text x="418" y="358" fill="#059669" fontSize="11.5" fontWeight="600">• tecnico_id (FK nullable)</text>
            <text x="418" y="376" fill="#d97706" fontSize="11.5" fontWeight="600">• categoria_id (FK)</text>
            <text x="418" y="394" fill="#334155" fontSize="11.5">• criado_em, resolvido_em</text>

            <rect x="220" y="472" width="220" height="116" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <rect x="220" y="472" width="220" height="30" rx="10" fill="#0f172a" />
            <rect x="220" y="490" width="220" height="12" fill="#0f172a" />
            <text x="330" y="492" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="700">COMENTARIOS</text>
            <text x="234" y="518" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK)</text>
            <text x="234" y="536" fill="#7c3aed" fontSize="11.5" fontWeight="600">• empresa_id (FK)</text>
            <text x="234" y="554" fill="#0284c7" fontSize="11.5">• chamado_id (FK), autor_id (FK)</text>
            <text x="234" y="572" fill="#334155" fontSize="11.5">• mensagem, interno (BOOL)</text>

            <rect x="610" y="472" width="255" height="116" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <rect x="610" y="472" width="255" height="30" rx="10" fill="#0f172a" />
            <rect x="610" y="490" width="255" height="12" fill="#0f172a" />
            <text x="737" y="492" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="700">HISTORICO_CHAMADOS</text>
            <text x="624" y="518" fill="#0f172a" fontSize="11.5" fontWeight="700">• id (PK)</text>
            <text x="624" y="536" fill="#7c3aed" fontSize="11.5" fontWeight="600">• empresa_id (FK)</text>
            <text x="624" y="554" fill="#0284c7" fontSize="11.5">• chamado_id (FK), usuario_id (FK)</text>
            <text x="624" y="572" fill="#334155" fontSize="11.5">• campo_alterado, valor_anterior, novo</text>
          </svg>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Cardinalidades e Regras de Negócio do DER</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Relacionamento</th>
                <th>Cardinalidade</th>
                <th>Chave Estrangeira</th>
                <th>Regra de Negócio</th>
              </tr>
            </thead>
            <tbody>
              {RELATIONSHIPS.map((item) => (
                <tr key={item.rel}>
                  <td>
                    <strong>{item.rel}</strong>
                  </td>
                  <td>
                    <span className="badge badge-prio-media">{item.card}</span>
                  </td>
                  <td className="mono" style={{ fontSize: 12 }}>
                    {item.fk}
                  </td>
                  <td>{item.regra}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
