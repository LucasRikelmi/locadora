-- A previsão fica em locacao.data_devolucao. Aqui entra quando o carro voltou de fato.
ALTER TABLE contrato_locacao ADD COLUMN data_devolucao_real timestamp(6);
