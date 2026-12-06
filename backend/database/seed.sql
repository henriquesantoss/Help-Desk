
INSERT INTO empresas (nome, slug, status_assinatura, cor_primaria)
VALUES
    ('HelpDesk Pro (Plataforma)', 'plataforma', 'ativa', '#0f172a'),
    ('TechNova Soluções', 'technova', 'ativa', '#4f46e5'),
    ('Clínica Vida Mais', 'vidamais', 'ativa', '#059669')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, is_super_admin, ativo)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'plataforma'),
        'Dono do SaaS',
        'dono@helpdeskpro.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'admin',
        TRUE,
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, ativo)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Ana Carolina',
        'admin@technova.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'admin',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Bruno Mendes',
        'tecnico@technova.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'tecnico',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Carla Souza',
        'tecnico2@technova.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'tecnico',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Diego Ferreira',
        'cliente@technova.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'cliente',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Fernanda Lima',
        'cliente2@technova.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'cliente',
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role, ativo)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Ricardo Alves',
        'admin@vidamais.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'admin',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Juliana Prado',
        'tecnico@vidamais.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'tecnico',
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Marcos Rocha',
        'cliente@vidamais.com',
        '$2b$10$O8pQgaTEnPFFqF3K5uW79.6p3tAa9Ujxf6FSV7x4iQcavR9biM4i6',
        'cliente',
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

INSERT INTO categorias (empresa_id, nome, descricao, sla_horas, ativo)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Suporte Técnico',
        'Erros em sistemas internos, impressoras, estações de trabalho e softwares.',
        8,
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Acessos e Permissões',
        'Reset de senha, liberação de perfil, MFA e criação de contas corporativas.',
        4,
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Infraestrutura e Rede',
        'VPN, Wi-Fi corporativo, servidores, switches e conectividade.',
        6,
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'Financeiro e Faturamento',
        'Notas fiscais, boletos, reembolsos e dúvidas contratuais.',
        24,
        TRUE
    )
ON CONFLICT (empresa_id, nome) DO NOTHING;

INSERT INTO categorias (empresa_id, nome, descricao, sla_horas, ativo)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Prontuário Eletrônico',
        'Suporte ao sistema de prontuários, receitas digitais e assinaturas.',
        4,
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Equipamentos Clínicos',
        'Impressoras térmicas, leitores biométricos e monitores de consultório.',
        6,
        TRUE
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'Recepção e Agenda',
        'Confirmação de consultas, painel de senhas e integração de convênios.',
        12,
        TRUE
    )
ON CONFLICT (empresa_id, nome) DO NOTHING;

INSERT INTO chamados (
    empresa_id, protocolo, titulo, descricao, status, prioridade,
    solicitante_id, tecnico_id, categoria_id, resolvido_em
)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'HD-2026-0001',
        'Erro 500 ao emitir relatório mensal no ERP',
        'Ao tentar gerar o relatório de fechamento financeiro em PDF, o sistema retorna erro HTTP 500 desde hoje às 08h30.',
        'em_andamento',
        'urgente',
        (SELECT id FROM usuarios WHERE email = 'cliente@technova.com'),
        (SELECT id FROM usuarios WHERE email = 'tecnico@technova.com'),
        (SELECT id FROM categorias WHERE nome = 'Suporte Técnico' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'technova')),
        NULL
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'HD-2026-0002',
        'Solicitação de acesso VPN para trabalho remoto',
        'Preciso de habilitação do cliente VPN corporativo no meu notebook antes da viagem de quinta-feira.',
        'aberto',
        'alta',
        (SELECT id FROM usuarios WHERE email = 'cliente2@technova.com'),
        NULL,
        (SELECT id FROM categorias WHERE nome = 'Infraestrutura e Rede' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'technova')),
        NULL
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'HD-2026-0003',
        'Redefinição de autenticação em dois fatores (MFA)',
        'Troquei de aparelho celular e perdi os códigos do aplicativo autenticador para acessar o portal.',
        'aguardando_cliente',
        'media',
        (SELECT id FROM usuarios WHERE email = 'cliente@technova.com'),
        (SELECT id FROM usuarios WHERE email = 'tecnico2@technova.com'),
        (SELECT id FROM categorias WHERE nome = 'Acessos e Permissões' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'technova')),
        NULL
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'technova'),
        'HD-2026-0004',
        'Segunda via de nota fiscal de serviços de outubro',
        'Solicito envio do XML e PDF da NF-e referente à competência anterior para conferência contábil.',
        'resolvido',
        'baixa',
        (SELECT id FROM usuarios WHERE email = 'cliente2@technova.com'),
        (SELECT id FROM usuarios WHERE email = 'tecnico@technova.com'),
        (SELECT id FROM categorias WHERE nome = 'Financeiro e Faturamento' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'technova')),
        CURRENT_TIMESTAMP - INTERVAL '1 day'
    )
ON CONFLICT (empresa_id, protocolo) DO NOTHING;

INSERT INTO chamados (
    empresa_id, protocolo, titulo, descricao, status, prioridade,
    solicitante_id, tecnico_id, categoria_id, resolvido_em
)
VALUES
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'HD-2026-0001',
        'Painel de senhas da recepção travado na sala 3',
        'A TV da recepção principal parou de chamar as senhas do consultório 3 após queda rápida de energia.',
        'em_andamento',
        'urgente',
        (SELECT id FROM usuarios WHERE email = 'cliente@vidamais.com'),
        (SELECT id FROM usuarios WHERE email = 'tecnico@vidamais.com'),
        (SELECT id FROM categorias WHERE nome = 'Recepção e Agenda' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'vidamais')),
        NULL
    ),
    (
        (SELECT id FROM empresas WHERE slug = 'vidamais'),
        'HD-2026-0002',
        'Certificado digital A3 não aparece no prontuário',
        'Ao tentar assinar a receita digital no consultório 2, o leitor biométrico e o token não são listados.',
        'aberto',
        'alta',
        (SELECT id FROM usuarios WHERE email = 'cliente@vidamais.com'),
        NULL,
        (SELECT id FROM categorias WHERE nome = 'Prontuário Eletrônico' AND empresa_id = (SELECT id FROM empresas WHERE slug = 'vidamais')),
        NULL
    )
ON CONFLICT (empresa_id, protocolo) DO NOTHING;

INSERT INTO comentarios (empresa_id, chamado_id, autor_id, mensagem, interno)
SELECT e.id, c.id, u.id,
    'Olá! O erro acontece apenas no filtro por centro de custo ou em qualquer período selecionado?',
    FALSE
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'tecnico@technova.com'
WHERE e.slug = 'technova'
  AND NOT EXISTS (
      SELECT 1 FROM comentarios cm
      WHERE cm.chamado_id = c.id
        AND cm.mensagem LIKE 'Olá! O erro acontece apenas no filtro%'
  );

INSERT INTO comentarios (empresa_id, chamado_id, autor_id, mensagem, interno)
SELECT e.id, c.id, u.id,
    'Acontece em qualquer período quando marco a opção de exportar gráficos junto com a tabela.',
    FALSE
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'cliente@technova.com'
WHERE e.slug = 'technova'
  AND NOT EXISTS (
      SELECT 1 FROM comentarios cm
      WHERE cm.chamado_id = c.id
        AND cm.mensagem LIKE 'Acontece em qualquer período%'
  );

INSERT INTO comentarios (empresa_id, chamado_id, autor_id, mensagem, interno)
SELECT e.id, c.id, u.id,
    '[Nota Interna] Stacktrace no serviço de PDF apontou falta de memória no worker de renderização. Ajustar limite de heap.',
    TRUE
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'tecnico@technova.com'
WHERE e.slug = 'technova'
  AND NOT EXISTS (
      SELECT 1 FROM comentarios cm
      WHERE cm.chamado_id = c.id
        AND cm.interno = TRUE
        AND cm.mensagem LIKE '%Stacktrace no serviço de PDF%'
  );

INSERT INTO comentarios (empresa_id, chamado_id, autor_id, mensagem, interno)
SELECT e.id, c.id, u.id,
    'Já estou verificando a conexão do terminal da recepção com o servidor de fila.',
    FALSE
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'tecnico@vidamais.com'
WHERE e.slug = 'vidamais'
  AND NOT EXISTS (
      SELECT 1 FROM comentarios cm
      WHERE cm.chamado_id = c.id
        AND cm.mensagem LIKE 'Já estou verificando a conexão%'
  );

INSERT INTO historico_chamados (empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo)
SELECT e.id, c.id, u.id, 'criacao', NULL, 'aberto'
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'cliente@technova.com'
WHERE e.slug = 'technova'
  AND NOT EXISTS (
      SELECT 1 FROM historico_chamados h
      WHERE h.chamado_id = c.id AND h.campo_alterado = 'criacao'
  );

INSERT INTO historico_chamados (empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo)
SELECT e.id, c.id, u.id, 'status', 'aberto', 'em_andamento'
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'tecnico@technova.com'
WHERE e.slug = 'technova'
  AND NOT EXISTS (
      SELECT 1 FROM historico_chamados h
      WHERE h.chamado_id = c.id AND h.campo_alterado = 'status' AND h.valor_novo = 'em_andamento'
  );

INSERT INTO historico_chamados (empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo)
SELECT e.id, c.id, u.id, 'criacao', NULL, 'aberto'
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'cliente@vidamais.com'
WHERE e.slug = 'vidamais'
  AND NOT EXISTS (
      SELECT 1 FROM historico_chamados h
      WHERE h.chamado_id = c.id AND h.campo_alterado = 'criacao'
  );

INSERT INTO historico_chamados (empresa_id, chamado_id, usuario_id, campo_alterado, valor_anterior, valor_novo)
SELECT e.id, c.id, u.id, 'tecnico_id', NULL, 'Juliana Prado'
FROM empresas e
JOIN chamados c ON c.empresa_id = e.id AND c.protocolo = 'HD-2026-0001'
JOIN usuarios u ON u.empresa_id = e.id AND u.email = 'tecnico@vidamais.com'
WHERE e.slug = 'vidamais'
  AND NOT EXISTS (
      SELECT 1 FROM historico_chamados h
      WHERE h.chamado_id = c.id AND h.campo_alterado = 'tecnico_id'
  );
