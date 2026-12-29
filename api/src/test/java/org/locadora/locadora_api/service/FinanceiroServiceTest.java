package org.locadora.locadora_api.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.locadora.locadora_api.PostgresDeTeste;
import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.*;
import org.locadora.locadora_api.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Import(PostgresDeTeste.class)
class FinanceiroServiceTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 3, 31);

    @Autowired FinanceiroService service;
    @Autowired VeiculoService veiculoService;
    @Autowired VeiculoRepository veiculos;
    @Autowired ClienteRepository clientes;
    @Autowired UsuarioRepository usuarios;
    @Autowired JdbcTemplate banco;

    Long cliente;
    Long funcionario;
    Long carro;
    Long outroCarro;

    @BeforeEach
    void preparar() {
        banco.execute("TRUNCATE pagamento, ocorrencia, locacao, contrato_locacao, manutencao, veiculo RESTART IDENTITY CASCADE");
        cliente = clientes.save(new Cliente("Cliente", "123")).getId();
        Usuario u = new Usuario("financeiro" + System.nanoTime());
        u.setSenha("x");
        u.setPerfil(Perfil.GESTOR);
        funcionario = usuarios.save(u).getId();
        carro = novoCarro("AAA1A11");
        outroCarro = novoCarro("BBB2B22");
    }

    private Long novoCarro(String placa) {
        Veiculo v = new Veiculo();
        v.setPlaca(placa);
        v.setStatus(StatusVeiculo.MANUTENCAO);
        return veiculos.save(v).getId();
    }

    private Long contrato(String abertura, String devolucao) {
        return banco.queryForObject("""
                INSERT INTO contrato_locacao (data_contrato, status, valor_total, versao, id_cliente, id_funcionario, data_devolucao_real)
                VALUES (?::date, 'FECHADO', 0, 0, ?, ?, ?::timestamp) RETURNING id""", Long.class, abertura, cliente, funcionario, devolucao);
    }

    private void locacao(Long contrato, Long veiculo, String valor) {
        banco.update("INSERT INTO locacao (id_contrato, id_veiculo, valor_locacao) VALUES (?, ?, ?)", contrato, veiculo, new BigDecimal(valor));
    }

    private void pago(Long contrato, String valor, String forma) {
        banco.update("INSERT INTO pagamento (id_contrato, valor_total, tipo_pagamento) VALUES (?, ?, ?)", contrato, new BigDecimal(valor), forma);
    }

    @Test
    void somaPeloDiaDaDevolucaoEMostraMesParado() {
        Long virouOMes = contrato("2026-02-25", "2026-03-01T00:00");
        locacao(virouOMes, carro, "100");
        pago(virouOMes, "100", "PIX");
        Long antigo = contrato("2026-01-10", null); // sem data de devolução: vale a da abertura
        locacao(antigo, carro, "50");
        pago(antigo, "50", "PIX");
        Long hojeANoite = contrato("2026-03-30", "2026-03-31T23:30");
        locacao(hojeANoite, carro, "30");
        pago(hojeANoite, "30", "DINHEIRO");
        Long foraDoPeriodo = contrato("2025-12-01", "2025-12-31T23:59");
        locacao(foraDoPeriodo, carro, "999");
        pago(foraDoPeriodo, "999", "PIX");

        var resumo = service.resumir(3, HOJE);

        assertThat(resumo.meses()).extracting(FinanceiroService.Mes::mes)
                .containsExactly(YearMonth.of(2026, 1), YearMonth.of(2026, 2), YearMonth.of(2026, 3));
        assertThat(resumo.meses()).extracting(m -> m.recebido().intValue()).containsExactly(50, 0, 130);
        assertThat(resumo.formas()).extracting(f -> f.tipo() + " " + f.valor().intValue() + " " + f.contratos())
                .containsExactly("PIX 150 2", "DINHEIRO 30 1");
    }

    @Test
    void comparaComOMesmoDiaDoMesAnterior() {
        for (String dia : new String[]{"2026-02-10", "2026-02-20"}) {
            Long c = contrato(dia, dia + "T10:00");
            locacao(c, carro, "10");
            pago(c, "10", "PIX");
        }
        assertThat(service.resumir(1, LocalDate.of(2026, 3, 10)).mesAnteriorAteHoje()).isEqualByComparingTo("10");
        assertThat(service.resumir(1, HOJE).mesAnteriorAteHoje()).isEqualByComparingTo("20");
    }

    @Test
    void divideOPagamentoEntreOsCarrosDoContrato() {
        Long c = contrato("2026-03-01", "2026-03-05T10:00");
        locacao(c, carro, "300");
        locacao(c, outroCarro, "100");
        pago(c, "200", "CREDITO"); // com desconto
        banco.update("INSERT INTO manutencao (data, custo, id_veiculo) VALUES ('2026-03-02', 80, ?)", outroCarro);

        assertThat(service.resumir(1, HOJE).carros())
                .extracting(x -> x.veiculoId() + " " + x.recebido().intValue() + " " + x.oficina().intValue())
                .containsExactly(carro + " 150 0", outroCarro + " 50 80");
    }

    @Test
    void contratoDeCortesiaNaoQuebraADivisao() {
        Long c = contrato("2026-03-01", "2026-03-05T10:00");
        locacao(c, carro, "0");
        locacao(c, outroCarro, "0");
        pago(c, "40", "PIX");
        assertThat(service.resumir(1, HOJE).carros()).extracting(x -> x.recebido().intValue()).containsExactly(20, 20);
    }

    @Test
    void liberarDaOficinaRegistraADespesaDoDia() {
        veiculoService.liberarDaManutencao(carro, new DadosLiberacao("Pintura", new BigDecimal("350.50")));
        veiculoService.liberarDaManutencao(outroCarro, null);

        var resumo = service.resumir(1, LocalDate.now());
        assertThat(resumo.meses().get(0).oficina()).isEqualByComparingTo("350.50");
        assertThat(resumo.carros()).extracting(FinanceiroService.Carro::veiculoId).containsExactly(carro);
    }

    @Test
    void custoNegativoNaoLiberaOCarro() {
        assertThatThrownBy(() -> veiculoService.liberarDaManutencao(carro, new DadosLiberacao("x", new BigDecimal("-1"))))
                .isInstanceOf(RegraNegocioException.class);
        assertThat(veiculos.findById(carro).orElseThrow().getStatus()).isEqualTo(StatusVeiculo.MANUTENCAO);
    }

    @Test
    void movimentosTrazemEntradasESaidasDoPeriodoComOsDiasDasPontas() {
        Long c = contrato("2026-03-01", "2026-03-31T23:30");
        locacao(c, outroCarro, "300");
        locacao(c, carro, "100");
        pago(c, "400", "PIX");
        banco.update("INSERT INTO manutencao (data, custo, descricao, id_veiculo) VALUES ('2026-03-01', 80, 'Pneu', ?), ('2026-02-28', 9, 'Fora', ?)", carro, carro);

        var linhas = service.movimentos(LocalDate.of(2026, 3, 1), HOJE);

        assertThat(linhas).extracting(m -> m.dia() + " " + m.origem() + " " + m.descricao() + " " + m.placas() + " " + m.valor().intValue())
                .containsExactly("2026-03-01 OFICINA Pneu AAA1A11 -80", "2026-03-31 CONTRATO Cliente AAA1A11, BBB2B22 400");
        assertThatThrownBy(() -> service.movimentos(HOJE, HOJE.minusDays(1))).isInstanceOf(RegraNegocioException.class);
    }

    @Test
    void contratoAbertoNaoContaComoRecebido() {
        Long c = contrato("2026-03-01", null);
        locacao(c, carro, "500");
        assertThat(service.resumir(1, HOJE).meses().get(0).recebido()).isEqualByComparingTo("0");
    }
}
