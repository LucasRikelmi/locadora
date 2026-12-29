package org.locadora.locadora_api.service;

import org.locadora.locadora_api.exception.RegraNegocioException;
import org.locadora.locadora_api.model.DadosLiberacao;
import org.locadora.locadora_api.model.Manutencao;
import org.locadora.locadora_api.model.StatusVeiculo;
import org.locadora.locadora_api.model.Veiculo;
import org.locadora.locadora_api.repository.LocacaoRepository;
import org.locadora.locadora_api.repository.ManutencaoRepository;
import org.locadora.locadora_api.repository.ModeloRepository;
import org.locadora.locadora_api.repository.VeiculoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@Service
public class VeiculoService {

    private static final BigDecimal CUSTO_MAXIMO = new BigDecimal("1000000");
    private static final int DESCRICAO_MAXIMA = 200;

    private final VeiculoRepository repository;
    private final LocacaoRepository locacaoRepository;
    private final ModeloRepository modeloRepository;
    private final ManutencaoRepository manutencaoRepository;

    public VeiculoService(VeiculoRepository repository, LocacaoRepository locacaoRepository,
                             ModeloRepository modeloRepository, ManutencaoRepository manutencaoRepository) {
        this.repository = repository;
        this.locacaoRepository = locacaoRepository;
        this.modeloRepository = modeloRepository;
        this.manutencaoRepository = manutencaoRepository;
    }

    public List<Veiculo> listar() {
        return repository.findAll();
    }

    public Veiculo buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Veículo não encontrado."));
    }

    // Cadastro/edição. O status NÃO vem do formulário: ele é controlado pelo
    // fluxo de contratos (antes, editar um carro alugado o "liberava").
    @Transactional
    public Veiculo salvar(Veiculo dados) {
        if (dados.getModelo() == null || dados.getModelo().getId() == null) {
            throw RegraNegocioException.invalido("Selecione o modelo do veículo.");
        }
        dados.setModelo(modeloRepository.findById(dados.getModelo().getId())
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Modelo não encontrado.")));
        if (dados.getId() == null) {
            dados.setStatus(StatusVeiculo.DISPONIVEL);
            return repository.save(dados);
        }
        Veiculo atual = repository.findByIdParaAtualizacao(dados.getId())
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Veículo não encontrado."));
        atual.setPlaca(dados.getPlaca());
        atual.setCor(dados.getCor());
        atual.setChassi(dados.getChassi());
        atual.setRenavam(dados.getRenavam());
        atual.setModelo(dados.getModelo());
        if (dados.getKm() != null) {
            if (atual.getKm() != null && dados.getKm() < atual.getKm()) {
                throw RegraNegocioException.invalido("A quilometragem não pode diminuir.");
            }
            atual.setKm(dados.getKm());
        }
        return atual;
    }

    // Único caminho de volta de MANUTENCAO para DISPONIVEL: sem ele, o carro
    // devolvido com avaria nunca mais poderia ser alugado.
    @Transactional
    public Veiculo liberarDaManutencao(Long id, DadosLiberacao dados) {
        Veiculo veiculo = repository.findByIdParaAtualizacao(id)
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Veículo não encontrado."));
        if (veiculo.getStatus() != StatusVeiculo.MANUTENCAO) {
            throw RegraNegocioException.conflito("Só veículo em manutenção pode ser liberado.");
        }
        if (dados != null && dados.custo() != null && dados.custo().signum() != 0) {
            manutencaoRepository.save(despesa(veiculo, dados));
        }
        veiculo.setStatus(StatusVeiculo.DISPONIVEL);
        return veiculo;
    }

    private static Manutencao despesa(Veiculo veiculo, DadosLiberacao dados) {
        if (dados.custo().signum() < 0 || dados.custo().compareTo(CUSTO_MAXIMO) > 0) {
            throw RegraNegocioException.invalido("O custo da oficina precisa ficar entre zero e um milhão.");
        }
        if (dados.descricao() != null && dados.descricao().length() > DESCRICAO_MAXIMA) {
            throw RegraNegocioException.invalido("Descreva o serviço em até " + DESCRICAO_MAXIMA + " caracteres.");
        }
        Manutencao m = new Manutencao();
        m.setVeiculo(veiculo);
        m.setData(new Date());
        m.setDescricao(dados.descricao());
        m.setCusto(dados.custo());
        return m;
    }

    @Transactional
    public void excluir(Long id) {
        Veiculo veiculo = repository.findByIdParaAtualizacao(id)
                .orElseThrow(() -> RegraNegocioException.naoEncontrado("Veículo não encontrado."));
        if (locacaoRepository.existsByVeiculoId(id)) {
            throw RegraNegocioException.conflito("Veículo com histórico de locações não pode ser excluído.");
        }
        repository.delete(veiculo);
    }
}
