-- Pessoas, documentos e placas inventados. Só roda com o perfil "demo" e em banco vazio.
DO $$
DECLARE h record; contrato bigint;
BEGIN
IF EXISTS (SELECT 1 FROM usuario) THEN RETURN; END IF;

-- Senha dos dois: locadora-demo
INSERT INTO usuario (nome, login, senha, perfil) VALUES
  ('Fernanda Lima', 'operador', '$2a$10$zM2W5f2XLe9Rk.2cOIPmWuNGs9gHizn99PyvFJQxWSKaGqzI93ahS', 'OPERADOR'),
  ('Marcos Teixeira', 'gestor', '$2a$10$zM2W5f2XLe9Rk.2cOIPmWuNGs9gHizn99PyvFJQxWSKaGqzI93ahS', 'GESTOR');

INSERT INTO categoria (nome, valor_diaria) VALUES
  ('Econômico', 119.90), ('Sedan', 189.90), ('SUV', 269.90), ('Utilitário', 229.90);
INSERT INTO marca (nome) VALUES ('Fiat'), ('Volkswagen'), ('Toyota'), ('Jeep'), ('Chevrolet');
INSERT INTO modelo (nome, ano, id_marca, id_categoria)
SELECT m.nome, m.ano, ma.id, c.id
FROM (VALUES ('Mobi Like', 2024, 'Fiat', 'Econômico'), ('Polo Track', 2025, 'Volkswagen', 'Econômico'),
             ('Corolla XEi', 2024, 'Toyota', 'Sedan'), ('Virtus Highline', 2025, 'Volkswagen', 'Sedan'),
             ('Compass Longitude', 2024, 'Jeep', 'SUV'), ('S10 LT', 2023, 'Chevrolet', 'Utilitário')
     ) AS m (nome, ano, marca, categoria)
JOIN marca ma ON ma.nome = m.marca JOIN categoria c ON c.nome = m.categoria;

INSERT INTO veiculo (placa, cor, chassi, renavam, km, status, versao, id_modelo)
SELECT v.placa, v.cor, v.chassi, v.renavam, v.km, v.status, 0, m.id
FROM (VALUES ('RBX4A21', 'Branco', '9BD341A5XPY000101', '01234567890', 18200, 'ALUGADO', 'Mobi Like'),
             ('SFT2C45', 'Prata', '9BD341A5XPY000102', '01234567891', 9400, 'DISPONIVEL', 'Mobi Like'),
             ('QWE7J12', 'Cinza', '9BWBH6BF0R4000103', '01234567892', 22100, 'DISPONIVEL', 'Polo Track'),
             ('TGA1B90', 'Branco', '9BWBH6BF0R4000108', '01234567898', 3100, 'ALUGADO', 'Polo Track'),
             ('PLM3D88', 'Preto', '9BRBDWHE1R0000104', '01234567893', 31050, 'ALUGADO', 'Corolla XEi'),
             ('KJH5E09', 'Azul', '9BWDL5BZ0S4000105', '01234567894', 5200, 'DISPONIVEL', 'Virtus Highline'),
             ('ZXC9F33', 'Vermelho', '988675112RK000106', '01234567895', 41200, 'MANUTENCAO', 'Compass Longitude'),
             ('BNM1G77', 'Branco', '988675112RK000107', '01234567896', 12800, 'DISPONIVEL', 'Compass Longitude'),
             ('VBN6H54', 'Prata', '9BG148FK0PC000108', '01234567897', 56300, 'ALUGADO', 'S10 LT')
     ) AS v (placa, cor, chassi, renavam, km, status, modelo)
JOIN modelo m ON m.nome = v.modelo;

INSERT INTO contato (email, celular) VALUES
  ('ana.ribeiro@email.example', '(62) 09101-1001'), ('rafael.costa@email.example', '(62) 09202-2002'),
  ('carol.martins@email.example', '(62) 09303-3003'), ('diego.f@email.example', '(62) 09404-4004'),
  ('joao.nunes@email.example', '(62) 09505-5005');
INSERT INTO cliente (nome, cpf, cnh, id_contato)
SELECT c.nome, c.cpf, c.cnh, ct.id
FROM (VALUES ('Ana Paula Ribeiro', '123.456.789-00', '04512345678', 'ana.ribeiro@email.example'),
             ('Rafael Henrique Costa', '234.567.890-11', '04523456789', 'rafael.costa@email.example'),
             ('Carolina Martins', '345.678.901-22', '04534567890', 'carol.martins@email.example'),
             ('Diego Fernandes', '456.789.012-33', '04545678901', 'diego.f@email.example'),
             ('João Batista Nunes', '567.890.123-44', '04556789012', 'joao.nunes@email.example')
     ) AS c (nome, cpf, cnh, email)
JOIN contato ct ON ct.email = c.email;

-- Um ano de histórico para o financeiro. Sem sorteio: a mesma carga gera sempre os mesmos valores.
CREATE TEMP TABLE historico AS
WITH RECURSIVE viagem AS (
  SELECT v.id AS veiculo, 0 AS n, 2 + (v.id * 3 % 5)::int AS dias, current_date - 9 - (v.id * 5 % 11)::int AS volta FROM veiculo v
  UNION ALL
  SELECT veiculo, n + 1, 2 + ((veiculo * 3 + n * 7) % 6)::int, volta - dias - 7 - ((veiculo * 7 + n * 5) % 17)::int
  FROM viagem WHERE volta > current_date - 365
)
SELECT t.veiculo, t.n, t.volta - t.dias + time '09:00' AS retirada, t.volta + time '09:00' AS volta, t.dias * c.valor_diaria AS valor,
       (SELECT id FROM cliente ORDER BY id OFFSET (t.veiculo + t.n) % 5 LIMIT 1) AS cliente,
       (SELECT id FROM usuario ORDER BY id OFFSET (t.veiculo + t.n) % 2 LIMIT 1) AS funcionario,
       (ARRAY['PIX', 'CREDITO', 'PIX', 'DEBITO', 'CREDITO', 'PIX', 'DINHEIRO'])[1 + (t.veiculo * 2 + t.n) % 7] AS pagamento
FROM viagem t JOIN veiculo v ON v.id = t.veiculo JOIN modelo m ON m.id = v.id_modelo JOIN categoria c ON c.id = m.id_categoria;

FOR h IN SELECT * FROM historico ORDER BY retirada, veiculo LOOP
  INSERT INTO contrato_locacao (data_contrato, status, valor_caucao, valor_total, versao, id_cliente, id_funcionario, data_devolucao_real)
  VALUES (h.retirada::date, 'FECHADO', 500, h.valor, 0, h.cliente, h.funcionario, h.volta) RETURNING id INTO contrato;
  INSERT INTO locacao (data_retirada, data_devolucao, valor_locacao, id_cliente, id_contrato, id_veiculo)
  VALUES (h.retirada, h.volta, h.valor, h.cliente, contrato, h.veiculo);
  INSERT INTO pagamento (tipo_pagamento, valor_total, id_contrato) VALUES (h.pagamento, h.valor, contrato);
END LOOP;

INSERT INTO manutencao (data, descricao, custo, id_veiculo)
SELECT current_date - o.dias, o.descricao, o.custo, v.id
FROM (VALUES ('RBX4A21', 41, 'Troca de óleo e filtros', 289.90), ('PLM3D88', 63, 'Pastilhas de freio', 612.00),
             ('VBN6H54', 20, 'Embreagem', 2380.00), ('VBN6H54', 78, 'Suspensão dianteira', 1940.00), ('VBN6H54', 131, 'Quatro pneus', 2760.00),
             ('QWE7J12', 97, 'Bateria', 540.00), ('ZXC9F33', 118, 'Revisão de 40 mil km', 1180.00),
             ('BNM1G77', 152, 'Alinhamento e balanceamento', 220.00), ('SFT2C45', 205, 'Troca de óleo e filtros', 289.90),
             ('KJH5E09', 176, 'Para-brisa', 890.00), ('PLM3D88', 262, 'Revisão de 30 mil km', 940.00),
             ('RBX4A21', 298, 'Dois pneus', 780.00)
     ) AS o (placa, dias, descricao, custo) JOIN veiculo v ON v.placa = o.placa;

-- As datas são relativas ao dia da carga, para a agenda nunca nascer vazia.
CREATE TEMP TABLE carga (placa text, cliente text, funcionario text, retirada timestamp, prevista timestamp,
                         devolvida timestamp, valor numeric, caucao numeric, pagamento text, avaria text);
INSERT INTO carga VALUES
  ('QWE7J12', 'Rafael Henrique Costa', 'operador', current_date - 6 + time '09:00', current_date - 2 + time '09:00', current_date - 2 + time '08:40', 479.60, 500, 'PIX', NULL),
  ('ZXC9F33', 'Diego Fernandes', 'gestor', current_date - 5 + time '10:00', current_date - 1 + time '09:00', current_date - 1 + time '08:15', 1079.60, 800, 'CREDITO', 'Avaria na devolução: para-choque riscado'),
  ('RBX4A21', 'Ana Paula Ribeiro', 'operador', current_date - 2 + time '14:00', current_date + 3 + time '14:00', NULL, 599.50, 400, NULL, NULL),
  ('PLM3D88', 'Carolina Martins', 'gestor', current_date - 1 + time '08:30', current_date + 4 + time '08:30', NULL, 949.50, 600, NULL, NULL),
  ('VBN6H54', 'João Batista Nunes', 'operador', current_date - 5 + time '08:00', current_date - 1 + time '08:00', NULL, 919.60, 700, NULL, NULL),
  ('TGA1B90', 'Rafael Henrique Costa', 'operador', current_date + time '07:30', current_date + 7 + time '07:30', NULL, 839.30, 500, NULL, NULL);

INSERT INTO contrato_locacao (data_contrato, status, valor_caucao, valor_total, versao, id_cliente, id_funcionario, data_devolucao_real)
SELECT g.retirada::date, CASE WHEN g.devolvida IS NULL THEN 'ABERTO' ELSE 'FECHADO' END, g.caucao, g.valor, 0, c.id, u.id, g.devolvida
FROM carga g JOIN cliente c ON c.nome = g.cliente JOIN usuario u ON u.login = g.funcionario;
INSERT INTO locacao (data_retirada, data_devolucao, valor_locacao, id_cliente, id_contrato, id_veiculo)
SELECT g.retirada, g.prevista, g.valor, c.id, k.id, v.id
FROM carga g JOIN cliente c ON c.nome = g.cliente JOIN veiculo v ON v.placa = g.placa
JOIN contrato_locacao k ON k.id_cliente = c.id AND k.data_contrato = g.retirada::date;
INSERT INTO pagamento (tipo_pagamento, valor_total, id_contrato)
SELECT g.pagamento, g.valor, l.id_contrato
FROM carga g JOIN veiculo v ON v.placa = g.placa JOIN locacao l ON l.id_veiculo = v.id AND l.data_retirada = g.retirada
WHERE g.pagamento IS NOT NULL;
INSERT INTO ocorrencia (descricao, id_locacao)
SELECT g.avaria, l.id FROM carga g JOIN veiculo v ON v.placa = g.placa JOIN locacao l ON l.id_veiculo = v.id AND l.data_retirada = g.retirada
WHERE g.avaria IS NOT NULL;
END $$;
