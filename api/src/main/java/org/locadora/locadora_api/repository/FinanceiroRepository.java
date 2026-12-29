package org.locadora.locadora_api.repository;

import org.locadora.locadora_api.model.Pagamento;
import org.locadora.locadora_api.model.TipoPagamento;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// Somas feitas no banco. O pagamento entra no dia da devolução; contrato antigo,
// sem essa data, entra no dia em que foi aberto. Períodos: [de, ate).
public interface FinanceiroRepository extends Repository<Pagamento, Long> {

    interface ValorDoMes {
        LocalDate getMes();
        BigDecimal getValor();
    }

    interface ValorDaForma {
        TipoPagamento getTipo();
        BigDecimal getValor();
        long getContratos();
    }

    interface ValorDoCarro {
        Long getVeiculoId();
        BigDecimal getValor();
    }

    @Query(nativeQuery = true, value = """
            SELECT CAST(date_trunc('month', coalesce(c.data_devolucao_real, c.data_contrato)) AS date) AS mes, sum(p.valor_total) AS valor
            FROM pagamento p JOIN contrato_locacao c ON c.id = p.id_contrato
            WHERE coalesce(c.data_devolucao_real, c.data_contrato) >= :de AND coalesce(c.data_devolucao_real, c.data_contrato) < :ate
            GROUP BY 1""")
    List<ValorDoMes> recebidoPorMes(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    @Query(nativeQuery = true, value = """
            SELECT CAST(date_trunc('month', data) AS date) AS mes, sum(custo) AS valor
            FROM manutencao WHERE data >= :de AND data < :ate AND custo IS NOT NULL
            GROUP BY 1""")
    List<ValorDoMes> oficinaPorMes(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    @Query(nativeQuery = true, value = """
            SELECT coalesce(sum(p.valor_total), 0)
            FROM pagamento p JOIN contrato_locacao c ON c.id = p.id_contrato
            WHERE coalesce(c.data_devolucao_real, c.data_contrato) >= :de AND coalesce(c.data_devolucao_real, c.data_contrato) < :ate""")
    BigDecimal recebidoEntre(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    @Query(nativeQuery = true, value = """
            SELECT p.tipo_pagamento AS tipo, sum(p.valor_total) AS valor, count(*) AS contratos
            FROM pagamento p JOIN contrato_locacao c ON c.id = p.id_contrato
            WHERE coalesce(c.data_devolucao_real, c.data_contrato) >= :de AND coalesce(c.data_devolucao_real, c.data_contrato) < :ate
            GROUP BY 1 ORDER BY 2 DESC""")
    List<ValorDaForma> recebidoPorForma(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    // O pagamento é do contrato inteiro. Com mais de um carro, cada um leva a parte
    // proporcional ao preço da sua locação (partes iguais se todas custarem zero).
    @Query(nativeQuery = true, value = """
            SELECT veiculo AS "veiculoId", round(sum(valor), 2) AS valor
            FROM (SELECT l.id_veiculo AS veiculo,
                         p.valor_total * coalesce(l.valor_locacao / nullif(sum(l.valor_locacao) OVER (PARTITION BY c.id), 0),
                                                  1.0 / count(*) OVER (PARTITION BY c.id)) AS valor
                  FROM pagamento p JOIN contrato_locacao c ON c.id = p.id_contrato JOIN locacao l ON l.id_contrato = c.id
                  WHERE coalesce(c.data_devolucao_real, c.data_contrato) >= :de AND coalesce(c.data_devolucao_real, c.data_contrato) < :ate) partes
            GROUP BY veiculo""")
    List<ValorDoCarro> recebidoPorCarro(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    @Query(nativeQuery = true, value = """
            SELECT id_veiculo AS "veiculoId", sum(custo) AS valor
            FROM manutencao WHERE data >= :de AND data < :ate AND custo IS NOT NULL
            GROUP BY 1""")
    List<ValorDoCarro> oficinaPorCarro(@Param("de") LocalDate de, @Param("ate") LocalDate ate);

    interface LinhaDoCaixa {
        LocalDate getDia();
        String getOrigem();
        Long getContratoId();
        String getDescricao();
        String getPlacas();
        TipoPagamento getForma();
        BigDecimal getValor();
    }

    // Entradas e saídas em ordem, para o relatório. Contrato com vários carros sai em uma linha só.
    @Query(nativeQuery = true, value = """
            SELECT CAST(coalesce(c.data_devolucao_real, c.data_contrato) AS date) AS dia, 'CONTRATO' AS origem, c.id AS "contratoId",
                   cl.nome AS descricao, p.tipo_pagamento AS forma, p.valor_total AS valor,
                   (SELECT string_agg(v.placa, ', ' ORDER BY v.placa) FROM locacao l JOIN veiculo v ON v.id = l.id_veiculo WHERE l.id_contrato = c.id) AS placas
            FROM pagamento p JOIN contrato_locacao c ON c.id = p.id_contrato JOIN cliente cl ON cl.id = c.id_cliente
            WHERE coalesce(c.data_devolucao_real, c.data_contrato) >= :de AND coalesce(c.data_devolucao_real, c.data_contrato) < :ate
            UNION ALL
            SELECT m.data, 'OFICINA', NULL, m.descricao, NULL, -m.custo, v.placa
            FROM manutencao m LEFT JOIN veiculo v ON v.id = m.id_veiculo
            WHERE m.data >= :de AND m.data < :ate AND m.custo IS NOT NULL
            ORDER BY 1, 3""")
    List<LinhaDoCaixa> movimentos(@Param("de") LocalDate de, @Param("ate") LocalDate ate);
}
