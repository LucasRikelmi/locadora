package org.locadora.locadora_api.service;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.TipoPagamento;
import org.locadora.locadora_api.repository.FinanceiroRepository;
import org.locadora.locadora_api.repository.FinanceiroRepository.ValorDoCarro;
import org.locadora.locadora_api.repository.FinanceiroRepository.ValorDoMes;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class FinanceiroService {

    private static final int MAX_MESES = 24;

    public record Mes(YearMonth mes, BigDecimal recebido, BigDecimal oficina) {}

    public record Forma(TipoPagamento tipo, BigDecimal valor, long contratos) {}

    public record Carro(Long veiculoId, BigDecimal recebido, BigDecimal oficina) {}

    /** mesAnteriorAteHoje: recebido no mês passado até este mesmo dia, para comparar períodos iguais. */
    public record Resumo(List<Mes> meses, BigDecimal mesAnteriorAteHoje, List<Forma> formas, List<Carro> carros) {}

    private final FinanceiroRepository repository;

    public FinanceiroService(FinanceiroRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Resumo resumir(int meses, LocalDate hoje) {
        if (meses < 1 || meses > MAX_MESES) {
            throw RegraNegocioException.invalido("Escolha um período de 1 a " + MAX_MESES + " meses.");
        }
        YearMonth atual = YearMonth.from(hoje);
        YearMonth primeiro = atual.minusMonths(meses - 1L);
        LocalDate de = primeiro.atDay(1);
        LocalDate ate = hoje.plusDays(1);

        Map<YearMonth, BigDecimal> recebido = porMes(repository.recebidoPorMes(de, ate));
        Map<YearMonth, BigDecimal> oficina = porMes(repository.oficinaPorMes(de, ate));
        // Mês sem movimento também aparece, com zero.
        List<Mes> serie = Stream.iterate(primeiro, m -> m.plusMonths(1)).limit(meses)
                .map(m -> new Mes(m, recebido.getOrDefault(m, BigDecimal.ZERO), oficina.getOrDefault(m, BigDecimal.ZERO)))
                .toList();

        YearMonth anterior = atual.minusMonths(1);
        // Dia 31 contra um mês de 30: compara com o mês inteiro.
        LocalDate mesmoDia = anterior.atDay(Math.min(hoje.getDayOfMonth(), anterior.lengthOfMonth()));

        return new Resumo(serie,
                repository.recebidoEntre(anterior.atDay(1), mesmoDia.plusDays(1)),
                repository.recebidoPorForma(de, ate).stream()
                        .map(f -> new Forma(f.getTipo(), f.getValor(), f.getContratos())).toList(),
                carros(porCarro(repository.recebidoPorCarro(de, ate)), porCarro(repository.oficinaPorCarro(de, ate))));
    }

    public enum Origem { CONTRATO, OFICINA }

    /** Valor positivo entra, negativo sai. */
    public record Movimento(LocalDate dia, Origem origem, Long contratoId, String descricao, String placas,
                            TipoPagamento forma, BigDecimal valor) {}

    @Transactional(readOnly = true)
    public List<Movimento> movimentos(LocalDate de, LocalDate ate) {
        if (ate.isBefore(de)) {
            throw RegraNegocioException.invalido("A data final precisa ser igual ou depois da inicial.");
        }
        if (ate.isAfter(de.plusMonths(MAX_MESES))) {
            throw RegraNegocioException.invalido("Escolha um período de até " + MAX_MESES + " meses.");
        }
        return repository.movimentos(de, ate.plusDays(1)).stream()
                .map(l -> new Movimento(l.getDia(), Origem.valueOf(l.getOrigem()), l.getContratoId(), l.getDescricao(),
                        l.getPlacas(), l.getForma(), l.getValor()))
                .toList();
    }

    private static List<Carro> carros(Map<Long, BigDecimal> recebido, Map<Long, BigDecimal> oficina) {
        TreeSet<Long> ids = new TreeSet<>(recebido.keySet());
        ids.addAll(oficina.keySet());
        return ids.stream()
                .map(id -> new Carro(id, recebido.getOrDefault(id, BigDecimal.ZERO), oficina.getOrDefault(id, BigDecimal.ZERO)))
                .toList();
    }

    private static Map<YearMonth, BigDecimal> porMes(List<ValorDoMes> linhas) {
        return linhas.stream().collect(Collectors.toMap(l -> YearMonth.from(l.getMes()), ValorDoMes::getValor));
    }

    private static Map<Long, BigDecimal> porCarro(List<ValorDoCarro> linhas) {
        return linhas.stream().collect(Collectors.toMap(ValorDoCarro::getVeiculoId, ValorDoCarro::getValor));
    }
}
